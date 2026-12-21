/// <reference lib="deno.ns" />
// getLiquidityDeferredWithdrawalsAdmin — retiros diferidos por liquidez (admin).
// Equivalente a la Cloud Function getLiquidityDeferredWithdrawalsAdmin de Firebase.
// Lista retiros pendientes/procesando con info del usuario (bloqueo, pausa).

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { requireAdmin } from '../_shared/admin.ts';
import { query } from '../_shared/db.ts';

interface WithdrawalDoc {
  uid: string;
  amountMcm: number;
  feeMcm: number;
  netMcm: number;
  status: string;
  payoutNetwork?: string | null;
  payoutAddress?: string | null;
  requestedAt: number;
  payoutRetryAt?: number | null;
  payoutRetryCount?: number;
  payoutDeferredReason?: string | null;
  systemPaused?: boolean;
  [key: string]: unknown;
}

interface UserDoc {
  uid?: string;
  email?: string;
  nickname?: string | null;
  blocked?: boolean;
  blockedReason?: string | null;
  withdrawalsPayoutPaused?: boolean;
  [key: string]: unknown;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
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

    try {
      const rows = await query<{ id: string; data: WithdrawalDoc }>(
        "SELECT id, data FROM public.withdrawals WHERE data->>'status' = 'pending' OR data->>'status' = 'processing' ORDER BY (data->>'requestedAt')::bigint ASC"
      );

      // Cargar usuarios de una vez (para email/nickname/bloqueo).
      const uidSet = new Set<string>();
      for (const r of rows) {
        const uid = String(r.data.uid ?? '');
        if (uid) uidSet.add(uid);
      }
      const userMap = new Map<string, UserDoc>();
      if (uidSet.size > 0) {
        // Cargar todos los usuarios (volumen típico admin es manejable).
        const userRows = await query<{ id: string; data: UserDoc }>('SELECT id, data FROM public.users');
        for (const ur of userRows) {
          const uid = String(ur.data.uid ?? ur.id);
          userMap.set(uid, ur.data);
        }
      }

      let totalNetMcm = 0;
      const withdrawals = rows.map((r) => {
        const d = r.data;
        const uid = String(d.uid ?? '');
        const u = userMap.get(uid);
        const netMcm = round2(d.netMcm ?? 0);
        totalNetMcm = round2(totalNetMcm + netMcm);
        return {
          id: r.id,
          uid,
          email: u?.email ?? '',
          nickname: u?.nickname ?? null,
          amountMcm: d.amountMcm ?? 0,
          feeMcm: d.feeMcm ?? 0,
          netMcm,
          status: d.status ?? 'pending',
          payoutNetwork: d.payoutNetwork ?? null,
          payoutAddress: d.payoutAddress ?? null,
          requestedAt: d.requestedAt ?? 0,
          payoutRetryAt: d.payoutRetryAt ?? null,
          payoutRetryCount: d.payoutRetryCount ?? 0,
          payoutDeferredReason: d.payoutDeferredReason ?? null,
          systemPaused: d.systemPaused === true,
          userPaused: u?.withdrawalsPayoutPaused === true,
          blocked: u?.blocked === true,
          blockedReason: u?.blockedReason ?? null,
        };
      });

      return new Response(
        JSON.stringify({
          success: true,
          data: { withdrawals, totalNetMcm, count: withdrawals.length },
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