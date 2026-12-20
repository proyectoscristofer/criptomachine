/// <reference lib="deno.ns" />
// syncWithdrawals — sincroniza el estado de los retiros del usuario.
// Equivalente a la Cloud Function syncWithdrawals de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { query } from '../_shared/db.ts';

interface WithdrawalDoc {
  [key: string]: unknown;
}

Deno.serve(
  withCors(async (req) => {
    if (req.method !== 'POST' && req.method !== 'GET') {
      return new Response('Method not allowed', { status: 405 });
    }

    const userOrRes = requireUser(req);
    if (userOrRes instanceof Response) return userOrRes;
    const user = userOrRes as AuthUser;

    try {
      const rows = await query<{ data: WithdrawalDoc }>(
        "SELECT data FROM public.withdrawals WHERE data->>'uid' = $1 ORDER BY (data->>'requestedAt')::bigint DESC",
        [user.uid]
      );
      const withdrawals = rows.map((r) => r.data);

      return new Response(
        JSON.stringify({ success: true, data: { withdrawals } }),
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