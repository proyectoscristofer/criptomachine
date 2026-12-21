/// <reference lib="deno.ns" />
// setLiquidityWithdrawalSystemPauseAdmin — pausa/reanuda un retiro a nivel sistema (admin).
// Equivalente a la Cloud Function setLiquidityWithdrawalSystemPauseAdmin de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { requireAdmin } from '../_shared/admin.ts';
import { getDoc, setDoc } from '../_shared/db.ts';

interface WithdrawalDoc {
  uid: string;
  status: string;
  payoutRetryAt?: number | null;
  [key: string]: unknown;
}

Deno.serve(
  withCors(async (req) => {
    if (req.method !== 'POST') {
      return new Response('Method not allowed', { status: 405 });
    }

    const userOrRes = requireUser(req);
    if (userOrRes instanceof Response) return userOrRes;
    const user = userOrRes as AuthUser;

    const adminOrRes = await requireAdmin(user);
    if (adminOrRes instanceof Response) return adminOrRes;

    const body = await req.json().catch(() => ({}));
    const withdrawalId = String(body.withdrawalId ?? '').trim();
    const paused = body.paused === true;
    if (!withdrawalId) {
      return new Response(JSON.stringify({ error: 'withdrawalId required' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }

    try {
      const withdrawal = await getDoc<WithdrawalDoc>('public.withdrawals', withdrawalId);
      if (!withdrawal) {
        return new Response(JSON.stringify({ error: 'Retiro no encontrado' }), {
          status: 404, headers: { 'Content-Type': 'application/json' },
        });
      }

      const now = Date.now();
      const updated: WithdrawalDoc = {
        ...withdrawal,
        systemPaused: paused,
        payoutRetryAt: paused ? null : (withdrawal.payoutRetryAt ?? now),
        updatedAt: now,
        adminEditedAt: now,
        adminEditedBy: user.uid,
      };

      await setDoc('public.withdrawals', withdrawalId, updated as unknown as Record<string, unknown>);

      return new Response(
        JSON.stringify({
          success: true,
          message: paused ? 'Retiro pausado por sistema' : 'Retiro reanudado',
          data: { withdrawalId, paused },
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