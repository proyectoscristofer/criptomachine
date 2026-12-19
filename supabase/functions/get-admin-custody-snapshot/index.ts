/// <reference lib="deno.ns" />
// getAdminCustodySnapshot — balance de custodia (solo admin).
// Equivalente a la Cloud Function getAdminCustodySnapshot de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { requireAdmin } from '../_shared/admin.ts';
import { query } from '../_shared/db.ts';

interface WithdrawalDoc {
  uid: string;
  netMcm: number;
  status: string;
  payoutSystemPaused?: boolean;
  payoutUserPaused?: boolean;
  [key: string]: unknown;
}

interface UserDoc {
  uid: string;
  balance: number;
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

    try {
      const [withdrawalRows, userRows] = await Promise.all([
        query<{ data: WithdrawalDoc }>('SELECT data FROM public.withdrawals'),
        query<{ data: UserDoc }>('SELECT data FROM public.users'),
      ]);

      const openWithdrawals = withdrawalRows
        .map((r) => r.data)
        .filter((w) => ['pending', 'processing'].includes(w.status))
        .filter((w) => !w.payoutSystemPaused && !w.payoutUserPaused);

      const pendingUsd = openWithdrawals.reduce((s, w) => s + Number(w.netMcm ?? 0), 0);
      const mcmInCirculation = userRows.reduce((s, u) => s + Number(u.data.balance ?? 0), 0);

      return new Response(
        JSON.stringify({
          success: true,
          data: {
            provider: 'paykassa',
            fetchedAt: Date.now(),
            pendingUsd: Math.round(pendingUsd * 100) / 100,
            openWithdrawalsUsd: Math.round(pendingUsd * 100) / 100,
            mcmInCirculation: Math.round(mcmInCirculation * 100) / 100,
            availableUsd: 0,
            coverageRatio: 0,
            lowLiquidity: true,
            lines: [],
            note: 'Balance de PayKassa requiere API; consultar en el panel de PayKassa',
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
