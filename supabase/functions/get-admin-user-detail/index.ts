/// <reference lib="deno.ns" />
// getAdminUserDetail — detalle de un usuario para el admin.
// Equivalente a la Cloud Function getAdminUserDetail de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { requireAdmin } from '../_shared/admin.ts';
import { query } from '../_shared/db.ts';

interface UserDoc {
  uid: string;
  email: string;
  nickname?: string;
  balance: number;
  coupons: number;
  hasRecharged?: boolean;
  totalDepositedMcm?: number;
  farmExtraSlots?: number;
  birthdate?: string;
  nationality?: string;
  profileComplete?: boolean;
  referrerId?: string;
  referralPoints?: number;
  blocked?: boolean;
  blockedAt?: number;
  blockedReason?: string;
  withdrawalsBlocked?: boolean;
  withdrawalsBlockedAt?: number;
  withdrawalsPayoutPaused?: boolean;
  withdrawalsPayoutPausedAt?: number;
  withdrawBypassNewAccountLock?: boolean;
  withdrawBypassNewAccountLockAt?: number;
  mcmTransferBypassAgeLock?: boolean;
  mcmTransferBypassAgeLockAt?: number;
  withdrawalAddress?: string;
  withdrawalNetwork?: string;
  withdrawPinHash?: string;
  withdrawPinSetAt?: number;
  metaBotExpiresAt?: number;
  metaBotEnabled?: boolean;
  metaBotLastRunAt?: number;
  createdAt: number;
  updatedAt: number;
  [key: string]: unknown;
}

interface FarmDoc {
  uid: string;
  asics: Array<{ id: string; type: string; status: string; production: number; energyCost: number; disasterPaused?: boolean }>;
  totalProduction: number;
  totalEnergyCost: number;
  [key: string]: unknown;
}

interface DepositDoc {
  amountMcm: number;
  amountUsd: number;
  asset: string;
  paymentStatus: string;
  credited: boolean;
  createdAt: number;
  [key: string]: unknown;
}

interface WithdrawalDoc {
  amountMcm: number;
  netMcm: number;
  status: string;
  requestedAt: number;
  payoutNetwork?: string;
  payoutAddress?: string;
  [key: string]: unknown;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function isMachineMining(a: { status: string; disasterPaused?: boolean }): boolean {
  return a.status === 'active' && !a.disasterPaused;
}

function calcNetDailyProduction(production: number, energyCost: number): number {
  return round2(production - energyCost);
}

function summarizeFarm(farm: FarmDoc | null) {
  if (!farm) {
    return { machineCount: 0, mining: 0, active: 0, offline: 0, broken: 0, maintenance: 0, totalProduction: 0, totalEnergyCost: 0, netDailyProduction: 0, asicsByType: {} as Record<string, number> };
  }
  const asics = farm.asics ?? [];
  const machineCount = asics.length;
  let mining = 0, active = 0, offline = 0, broken = 0, maintenance = 0, totalProduction = 0, totalEnergyCost = 0;
  const asicsByType: Record<string, number> = {};
  for (const a of asics) {
    asicsByType[a.type] = (asicsByType[a.type] ?? 0) + 1;
    if (isMachineMining(a)) mining++;
    if (a.status === 'active') active++;
    else if (a.status === 'offline') offline++;
    else if (a.status === 'broken') broken++;
    else if (a.status === 'maintenance') maintenance++;
    if (isMachineMining(a)) {
      totalProduction = round2(totalProduction + a.production);
      totalEnergyCost = round2(totalEnergyCost + a.energyCost);
    }
  }
  return {
    machineCount,
    mining,
    active,
    offline,
    broken,
    maintenance,
    totalProduction,
    totalEnergyCost,
    netDailyProduction: calcNetDailyProduction(totalProduction, totalEnergyCost),
    asicsByType,
  };
}

function metaBotStatus(user: UserDoc, now = Date.now()) {
  const expiresAt = user.metaBotExpiresAt ?? 0;
  return {
    active: expiresAt > now,
    enabled: user.metaBotEnabled === true,
    running: user.metaBotEnabled === true && expiresAt > now,
    expiresAt: expiresAt > now ? expiresAt : null,
  };
}

Deno.serve(
  withCors(async (req) => {
    if (req.method !== 'GET' && req.method !== 'POST') {
      return new Response('Method not allowed', { status: 405 });
    }

    const userOrRes = requireUser(req);
    if (userOrRes instanceof Response) return userOrRes;
    const user = userOrRes as AuthUser;

    const adminOrRes = await requireAdmin(user);
    if (adminOrRes instanceof Response) return adminOrRes;

    const url = new URL(req.url);
    const uid = String(url.searchParams.get('uid') ?? '').trim();
    if (!uid) {
      return new Response(JSON.stringify({ error: 'uid required' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }

    try {
      const userRows = await query<{ id: string; data: UserDoc }>('SELECT id, data FROM public.users WHERE id = $1', [uid]);
      if (userRows.length === 0) {
        return new Response(JSON.stringify({ error: 'User not found' }), {
          status: 404, headers: { 'Content-Type': 'application/json' },
        });
      }
      const userData = userRows[0].data;

      const farmRows = await query<{ data: FarmDoc }>('SELECT data FROM public.farms WHERE id = $1', [uid]);
      const farm = farmRows.length > 0 ? farmRows[0].data : null;
      const farmStats = summarizeFarm(farm);

      const depositRows = await query<{ id: string; data: DepositDoc }>(
        "SELECT id, data FROM public.crypto_deposits WHERE data->>'uid' = $1 ORDER BY (data->>'createdAt')::bigint DESC LIMIT 10",
        [uid]
      );
      const withdrawalRows = await query<{ id: string; data: WithdrawalDoc }>(
        "SELECT id, data FROM public.withdrawals WHERE data->>'uid' = $1 ORDER BY (data->>'requestedAt')::bigint DESC LIMIT 10",
        [uid]
      );
      const listingRows = await query(
        "SELECT id FROM public.marketplace_listings WHERE data->>'sellerId' = $1",
        [uid]
      );

      // Referidos
      const referredRows = await query<{ data: UserDoc }>(
        "SELECT data FROM public.users WHERE data->>'referrerId' = $1",
        [uid]
      );
      const referralCount = referredRows.length;
      let referredDepositTotalMcm = 0;
      for (const refRow of referredRows) {
        const ref = refRow.data;
        if (ref.referrerId === uid) {
          const refUid = String(ref.uid ?? '');
          const deposits = await query<{ data: DepositDoc }>(
            "SELECT data FROM public.crypto_deposits WHERE data->>'uid' = $1 AND data->>'credited' = 'true'",
            [refUid]
          );
          for (const d of deposits) {
            referredDepositTotalMcm = round2(referredDepositTotalMcm + (d.data.amountMcm ?? 0));
          }
        }
      }

      // Depósitos acreditados del propio usuario
      const ownDeposits = await query<{ data: DepositDoc }>(
        "SELECT data FROM public.crypto_deposits WHERE data->>'uid' = $1 AND data->>'credited' = 'true'",
        [uid]
      );
      let totalDepositedMcm = 0;
      for (const d of ownDeposits) {
        totalDepositedMcm = round2(totalDepositedMcm + (d.data.amountMcm ?? 0));
      }
      totalDepositedMcm = totalDepositedMcm || (userData.totalDepositedMcm ?? 0);

      const referralMetrics = {
        referralCount,
        qualifiedReferralCount: userData.referralPoints ?? 0,
        referredDepositTotalMcm,
        referralProductionMcm: 0,
      };

      const summaryUser = {
        uid: String(userData.uid ?? uid),
        email: userData.email,
        nickname: userData.nickname ?? null,
        balance: userData.balance ?? 0,
        coupons: userData.coupons ?? 0,
        hasRecharged: userData.hasRecharged === true,
        totalDepositedMcm,
        metaBot: metaBotStatus(userData),
        farmExtraSlots: userData.farmExtraSlots ?? 0,
        machineCount: farmStats.machineCount,
        dailyProduction: farmStats.totalProduction,
        dailyEnergyCost: farmStats.totalEnergyCost,
        netDailyProduction: farmStats.netDailyProduction,
        referralCount,
        referralProductionMcm: 0,
        blocked: userData.blocked === true,
        blockedAt: userData.blockedAt ?? null,
        blockedReason: userData.blockedReason ?? null,
        withdrawalsBlocked: userData.withdrawalsBlocked === true,
        withdrawalsBlockedAt: userData.withdrawalsBlockedAt ?? null,
        withdrawalsPayoutPaused: userData.withdrawalsPayoutPaused === true,
        withdrawalsPayoutPausedAt: userData.withdrawalsPayoutPausedAt ?? null,
        withdrawBypassNewAccountLock: userData.withdrawBypassNewAccountLock === true,
        withdrawBypassNewAccountLockAt: userData.withdrawBypassNewAccountLockAt ?? null,
        mcmTransferBypassAgeLock: userData.mcmTransferBypassAgeLock === true,
        mcmTransferBypassAgeLockAt: userData.mcmTransferBypassAgeLockAt ?? null,
        withdrawalAddress: userData.withdrawalAddress ?? null,
        withdrawalNetwork: userData.withdrawalNetwork ?? null,
        hasWithdrawPin: Boolean(userData.withdrawPinHash),
        withdrawPinSetAt: userData.withdrawPinSetAt ?? null,
        birthdate: userData.birthdate,
        nationality: userData.nationality,
        profileComplete: userData.profileComplete,
        referrerId: userData.referrerId,
        createdAt: userData.createdAt,
        updatedAt: userData.updatedAt,
      };

      return new Response(
        JSON.stringify({
          success: true,
          data: {
            user: summaryUser,
            referralMetrics,
            sharedWithdrawalWalletAccounts: [],
            farm: farm
              ? {
                  uid: String(farm.uid ?? uid),
                  totalProduction: farmStats.totalProduction,
                  totalEnergyCost: farmStats.totalEnergyCost,
                  netDailyProduction: farmStats.netDailyProduction,
                  stats: farmStats,
                  asics: (farm.asics ?? []).map((a) => ({
                    id: a.id,
                    type: a.type,
                    status: a.status,
                    production: a.production,
                    energyCost: a.energyCost,
                    mining: isMachineMining(a),
                    netDailyProduction: isMachineMining(a)
                      ? calcNetDailyProduction(a.production, a.energyCost)
                      : 0,
                  })),
                }
              : null,
            recentDeposits: depositRows.map((d) => ({
              id: String(d.id),
              amountMcm: d.data.amountMcm ?? 0,
              amountUsd: d.data.amountUsd ?? 0,
              asset: d.data.asset ?? '',
              paymentStatus: d.data.paymentStatus ?? '',
              credited: d.data.credited === true,
              createdAt: d.data.createdAt ?? 0,
            })),
            recentWithdrawals: withdrawalRows.map((d) => ({
              id: String(d.id),
              amountMcm: d.data.amountMcm ?? 0,
              netMcm: d.data.netMcm ?? 0,
              status: d.data.status ?? '',
              requestedAt: d.data.requestedAt ?? 0,
              payoutNetwork: d.data.payoutNetwork ?? null,
              payoutAddress: d.data.payoutAddress ?? null,
            })),
            marketplaceListings: listingRows.length,
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Internal error';
      return new Response(JSON.stringify({ error: msg }), {
        status: 500, headers: { 'Content-Type': 'application/json' },
      });
    }
  })
);