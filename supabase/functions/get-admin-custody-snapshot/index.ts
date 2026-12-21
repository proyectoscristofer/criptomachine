/// <reference lib="deno.ns" />
// getAdminCustodySnapshot — balance de custodia (solo admin).
// Equivalente a la Cloud Function getAdminCustodySnapshot de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { requireAdmin } from '../_shared/admin.ts';
import { query } from '../_shared/db.ts';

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
          const [withdrawalAgg, userAgg] = await Promise.all([
            query<{ pending: string }>(
              `SELECT COALESCE(sum((data->>'netMcm')::numeric), 0)::text AS pending
               FROM public.withdrawals
               WHERE data->>'status' IN ('pending', 'processing')
                 AND NOT coalesce((data->>'payoutSystemPaused')::boolean, false)
                 AND NOT coalesce((data->>'payoutUserPaused')::boolean, false)`
            ),
            query<{ circulation: string }>(
              `SELECT COALESCE(sum((data->>'balance')::numeric), 0)::text AS circulation
               FROM public.users`
            ),
          ]);

          const pendingUsd = Number(withdrawalAgg[0]?.pending ?? 0);
          const mcmInCirculation = Number(userAgg[0]?.circulation ?? 0);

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
