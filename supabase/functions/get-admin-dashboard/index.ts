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
          // ---- Agregados con SQL (evita traer tablas completas al Edge Function) ----
          const [userAgg, withdrawalAgg, depositAgg, farmAgg] = await Promise.all([
            query<{ count: string; total_balance: string; recharged: string }>(
              `SELECT count(*) AS count,
                      COALESCE(sum((data->>'balance')::numeric), 0)::text AS total_balance,
                      count(*) FILTER (WHERE (data->>'hasRecharged')::boolean)::text AS recharged
               FROM public.users`
            ),
            query<{ total_withdrawn: string }>(
              `SELECT COALESCE(sum((data->>'amountMcm')::numeric), 0)::text AS total_withdrawn
               FROM public.withdrawals`
            ),
            query<{ total_deposited: string }>(
              `SELECT COALESCE(sum((data->>'amountMcm')::numeric) FILTER (WHERE coalesce((data->>'credited')::boolean, false)), 0)::text AS total_deposited
               FROM public.crypto_deposits`
            ),
            query<{ active: string; production: string; energy: string }>(
              `SELECT count(*) FILTER (WHERE a->>'status' = 'active' AND NOT coalesce((a->>'disasterPaused')::boolean, false))::text AS active,
                      COALESCE(sum((a->>'production')::numeric) FILTER (WHERE a->>'status' = 'active' AND NOT coalesce((a->>'disasterPaused')::boolean, false)), 0)::text AS production,
                      COALESCE(sum((a->>'energyCost')::numeric) FILTER (WHERE a->>'status' = 'active' AND NOT coalesce((a->>'disasterPaused')::boolean, false)), 0)::text AS energy
               FROM public.farms, jsonb_array_elements(coalesce(data->'asics', '[]'::jsonb)) AS a`
            ),
          ]);

          const uAgg = userAgg[0];
          const wAgg = withdrawalAgg[0];
          const dAgg = depositAgg[0];
          const fAgg = farmAgg[0];

          const totalUsers = Number(uAgg?.count ?? 0);
          const totalBalance = Number(uAgg?.total_balance ?? 0);
          const totalWithdrawn = Number(wAgg?.total_withdrawn ?? 0);
          const totalDepositedMcmTotal = Number(dAgg?.total_deposited ?? 0);
          const activeMachines = Number(fAgg?.active ?? 0);
          const totalDailyProduction = Number(fAgg?.production ?? 0);
          const totalDailyEnergyCost = Number(fAgg?.energy ?? 0);

          const aggregates = {
            totalUsers,
            totalMcmInCirculation: Math.round(totalBalance * 100) / 100,
            activeMachines,
            totalDailyProduction: round2(totalDailyProduction),
            totalDailyEnergyCost: round2(totalDailyEnergyCost),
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
          // Usar LIMIT/OFFSET en SQL en vez de cargar todos los usuarios en memoria.
          let whereSql = '';
          const params: unknown[] = [];
          if (search) {
            const term = `%${search.toLowerCase()}%`;
            params.push(term, term, term);
            whereSql = `WHERE lower(coalesce(data->>'email','')) LIKE $1
                        OR lower(coalesce(data->>'nickname','')) LIKE $2
                        OR lower(coalesce(data->>'uid', id::text)) LIKE $3`;
          }
          const orderSql = `ORDER BY (data->>'createdAt')::numeric DESC`;

          // Contar total filtrado para hasMore/nextCursor.
          const countRows = await query<{ count: string }>(
            `SELECT count(*) AS count FROM public.users ${whereSql}`,
            params
          );
          const totalFiltered = Number(countRows[0]?.count ?? 0);
          const offset = cursorDocId ? Number(cursorDocId) : 0;

          const pageRows = await query<{ id: string; data: UserDoc }>(
            `SELECT id, data FROM public.users ${whereSql} ${orderSql} LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
            [...params, pageSize, offset]
          );

          const nextOffset = offset + pageRows.length;
          const hasMore = nextOffset < totalFiltered;
          const nextCursorDocId = hasMore ? String(nextOffset) : null;

          // Construir resúmenes en paralelo.
          const summaries = await Promise.all(pageRows.map((r) => buildSummary(r)));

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
