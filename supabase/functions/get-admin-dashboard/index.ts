/// <reference lib="deno.ns" />
// getAdminDashboard — panel de administración.
// Equivalente a la Cloud Function getAdminDashboard de Firebase.
// Devuelve usuarios paginados (AdminUserSummary[]) + agregados.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { requireAdmin } from '../_shared/admin.ts';
import { query } from '../_shared/db.ts';

interface UserDoc {
  uid?: string;
  email?: string;
  nickname?: string | null;
  balance?: number;
  coupons?: number;
  hasRecharged?: boolean;
  totalDepositedMcm?: number;
  farmExtraSlots?: number;
  referrerId?: string;
  referralPoints?: number;
  blocked?: boolean;
  blockedAt?: number | null;
  blockedReason?: string | null;
  withdrawalsBlocked?: boolean;
  withdrawalsBlockedAt?: number | null;
  withdrawalsPayoutPaused?: boolean;
  withdrawalsPayoutPausedAt?: number | null;
  withdrawBypassNewAccountLock?: boolean;
  withdrawBypassNewAccountLockAt?: number | null;
  mcmTransferBypassAgeLock?: boolean;
  mcmTransferBypassAgeLockAt?: number | null;
  metaBotExpiresAt?: number;
  metaBotEnabled?: boolean;
  createdAt?: number;
  updatedAt?: number;
  [key: string]: unknown;
}

interface FarmDoc {
  uid?: string;
  asics?: Array<{ type: string; status: string; production: number; energyCost: number; disasterPaused?: boolean }>;
  totalProduction?: number;
  totalEnergyCost?: number;
  [key: string]: unknown;
}

interface DepositDoc {
  amountMcm?: number;
  amountUsd?: number;
  credited?: boolean;
  [key: string]: unknown;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function isMachineMining(a: { status: string; disasterPaused?: boolean }): boolean {
  return a.status === 'active' && !a.disasterPaused;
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
    netDailyProduction: round2(totalProduction - totalEnergyCost),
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

async function fetchFarm(uid: string): Promise<FarmDoc | null> {
  const rows = await query<{ data: FarmDoc }>('SELECT data FROM public.farms WHERE id = $1', [uid]);
  return rows.length > 0 ? rows[0].data : null;
}

async function countReferrals(uid: string): Promise<number> {
  const rows = await query<{ data: UserDoc }>(
    "SELECT data FROM public.users WHERE data->>'referrerId' = $1",
    [uid]
  );
  return rows.length;
}

/** Total MCM acreditado por depósitos crypto (credited=true) del usuario. */
async function userDepositedMcm(uid: string): Promise<number> {
  const rows = await query<{ data: DepositDoc }>(
    "SELECT data FROM public.crypto_deposits WHERE data->>'uid' = $1 AND data->>'credited' = 'true'",
    [uid]
  );
  let total = 0;
  for (const r of rows) total = round2(total + (r.data.amountMcm ?? 0));
  return total;
}

async function buildSummary(row: { id: string; data: UserDoc }) {
  const uid = String(row.data.uid ?? row.id);
  const userData = row.data;
  const farm = await fetchFarm(uid);
  const farmStats = summarizeFarm(farm);
  const [referralCount, totalDepositedMcm] = await Promise.all([
    countReferrals(uid),
    userDepositedMcm(uid),
  ]);

  return {
    uid,
    email: userData.email ?? '',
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
    createdAt: userData.createdAt ?? 0,
  };
}

function parseBool(value: unknown): boolean {
  return value === true || value === 'true';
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

    // Leer payload (POST body o query params).
    let body: Record<string, unknown> = {};
    if (req.method === 'POST') {
      try {
        body = await req.json();
      } catch {
        body = {};
      }
    } else {
      const url = new URL(req.url);
      for (const [k, v] of url.searchParams.entries()) body[k] = v;
    }

    const aggregatesOnly = parseBool(body.aggregatesOnly) || parseBool(body.includeAggregates);
    const search = String(body.search ?? '').trim();
    const cursorDocId = body.cursorDocId ? String(body.cursorDocId) : null;
    const pageSizeRaw = Number(body.pageSize ?? 50);
    const pageSize = Number.isFinite(pageSizeRaw) && pageSizeRaw > 0 ? Math.min(pageSizeRaw, 200) : 50;

    try {
      const [userRows, withdrawalRows, depositRows, allFarmRows] = await Promise.all([
        query<{ id: string; data: UserDoc }>('SELECT id, data FROM public.users'),
        query<{ data: Record<string, unknown> }>('SELECT data FROM public.withdrawals'),
        query<{ data: Record<string, unknown> }>('SELECT data FROM public.crypto_deposits'),
        query<{ id: string; data: FarmDoc }>('SELECT id, data FROM public.farms'),
      ]);

      // ---- Agregados ----
      let totalUsers = 0;
      let totalBalance = 0;
      let totalMcmInCirculation = 0;
      let rechargedUsers = 0;
      let totalWithdrawn = 0;
            let totalDepositedMcmTotal = 0;
      let activeMachines = 0;
      let totalDailyProduction = 0;
      let totalDailyEnergyCost = 0;

      for (const r of userRows) {
        const d = r.data;
        totalUsers++;
        const bal = Number(d.balance ?? 0);
        totalBalance += bal;
        totalMcmInCirculation += bal;
        if (d.hasRecharged === true) rechargedUsers++;
      }
      for (const r of withdrawalRows) {
        totalWithdrawn += Number((r.data as { amountMcm?: number }).amountMcm ?? 0);
      }
      for (const r of depositRows) {
              const dd = r.data as { amountMcm?: number; credited?: boolean };
              if (dd.credited !== false) totalDepositedMcmTotal += Number(dd.amountMcm ?? 0);
      }
      for (const fr of allFarmRows) {
        const stats = summarizeFarm(fr.data);
        activeMachines += stats.active;
        totalDailyProduction = round2(totalDailyProduction + stats.totalProduction);
        totalDailyEnergyCost = round2(totalDailyEnergyCost + stats.totalEnergyCost);
      }

      const aggregates = {
        totalUsers,
        totalMcmInCirculation: Math.round(totalMcmInCirculation * 100) / 100,
        activeMachines,
        totalDailyProduction,
        totalDailyEnergyCost,
        totalNetDailyProduction: round2(totalDailyProduction - totalDailyEnergyCost),
        totalDepositedMcm: Math.round(totalDepositedMcmTotal * 100) / 100,
      };

      if (aggregatesOnly) {
        return new Response(
          JSON.stringify({
            success: true,
            data: { users: [], pageSize, hasMore: false, nextCursorDocId: null, aggregates },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      // ---- Lista de usuarios (búsqueda / paginación) ----
      let filtered = userRows;
      if (search) {
        const term = search.toLowerCase();
        filtered = userRows.filter((r) => {
          const d = r.data;
          const email = String(d.email ?? '').toLowerCase();
          const nickname = String(d.nickname ?? '').toLowerCase();
          const uid = String(d.uid ?? r.id).toLowerCase();
          return email.includes(term) || nickname.includes(term) || uid.includes(term);
        });
      }

      // Ordenar por createdAt desc (más reciente primero).
      filtered.sort((a, b) => (Number(b.data.createdAt ?? 0)) - (Number(a.data.createdAt ?? 0)));

      // Paginación por cursor (uid).
      let pageUsers = filtered;
      if (cursorDocId) {
        const idx = filtered.findIndex((r) => String(r.data.uid ?? r.id) === cursorDocId);
        pageUsers = idx >= 0 ? filtered.slice(idx + 1) : filtered;
      }
      const hasMore = pageUsers.length > pageSize;
      const page = pageUsers.slice(0, pageSize);
      const nextCursorDocId = hasMore ? String(page[page.length - 1].data.uid ?? page[page.length - 1].id) : null;

      // Construir resúmenes en paralelo.
      const summaries = await Promise.all(page.map((r) => buildSummary(r)));

      return new Response(
        JSON.stringify({
          success: true,
          data: {
            users: summaries,
            pageSize,
            hasMore,
            nextCursorDocId,
            aggregates,
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Internal error';
      return new Response(JSON.stringify({ error: msg }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  })
);
