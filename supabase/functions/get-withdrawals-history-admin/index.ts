/// <reference lib="deno.ns" />
// getWithdrawalsHistoryAdmin — historial de retiros (solo admin).
// Equivalente a la Cloud Function getWithdrawalsHistoryAdmin de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { requireAdmin } from '../_shared/admin.ts';
import { query } from '../_shared/db.ts';

interface WithdrawalDoc {
  uid: string;
  amountMcm: number;
  status: string;
  requestedAt: number;
  [key: string]: unknown;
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
    const limit = Math.min(100, Math.max(1, Number(url.searchParams.get('limit') ?? 50)));
    const status = url.searchParams.get('status') ?? '';

    try {
      let sql = "SELECT data FROM public.withdrawals ORDER BY (data->>'requestedAt')::bigint DESC LIMIT $1";
      const params: unknown[] = [limit];
      if (status) {
        sql = "SELECT data FROM public.withdrawals WHERE data->>'status' = $1 ORDER BY (data->>'requestedAt')::bigint DESC LIMIT $2";
        params.unshift(status);
      }

      const rows = await query<{ data: WithdrawalDoc }>(sql, params);
      const withdrawals = rows.map((r) => r.data);

      return new Response(JSON.stringify({ success: true, data: { withdrawals } }), {
        status: 200, headers: { 'Content-Type': 'application/json' },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Internal error';
      return new Response(JSON.stringify({ error: msg }), {
        status: 500, headers: { 'Content-Type': 'application/json' },
      });
    }
  })
);
