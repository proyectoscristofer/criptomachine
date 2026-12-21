/// <reference lib="deno.ns" />
// cancelLiquidityDeferredWithdrawalAdmin — cancela un retiro diferido y reembolsa (admin).
// Equivalente a la Cloud Function cancelLiquidityDeferredWithdrawalAdmin de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { requireAdmin } from '../_shared/admin.ts';
import { transaction } from '../_shared/db.ts';

interface WithdrawalDoc {
  uid: string;
  amountMcm: number;
  netMcm: number;
  status: string;
  refundedAt?: number;
  [key: string]: unknown;
}

interface UserDoc {
  balance?: number;
  [key: string]: unknown;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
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
    if (!withdrawalId) {
      return new Response(JSON.stringify({ error: 'withdrawalId required' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }

    try {
      const result = await transaction(async (exec) => {
        const rows = await exec('SELECT data FROM public.withdrawals WHERE id = $1', [withdrawalId]);
        if (rows.length === 0) throw new Error('Retiro no encontrado');
        const withdrawal = rows[0].data as unknown as WithdrawalDoc;

        if (withdrawal.status !== 'pending' && withdrawal.status !== 'processing') {
          throw new Error('Solo se pueden cancelar retiros pendientes o en proceso');
        }
        if (withdrawal.refundedAt != null) {
          throw new Error('El retiro ya fue reembolsado');
        }

        const now = Date.now();
        const uid = String(withdrawal.uid ?? '');
        const netMcm = round2(withdrawal.netMcm ?? withdrawal.amountMcm ?? 0);

        // Reembolsar el netMcm al usuario.
        const userRows = await exec('SELECT data FROM public.users WHERE id = $1', [uid]);
        if (userRows.length === 0) throw new Error('Usuario no encontrado');
        const userData = userRows[0].data as unknown as UserDoc;
        const newBalance = round2((userData.balance ?? 0) + netMcm);

        await exec(
          `SELECT public.upsert_user($1, $2::jsonb)`,
          [uid, JSON.stringify({ ...userData, balance: newBalance, updatedAt: now })]
        );

        await exec(
          `INSERT INTO public.withdrawals (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [withdrawalId, JSON.stringify({ ...withdrawal, status: 'cancelled', cancelledAt: now, cancelledBy: user.uid, refundedAt: now, updatedAt: now })]
        );

        return { success: true, message: 'Retiro cancelado y reembolsado', data: { withdrawalId, uid, amountMcm: withdrawal.amountMcm ?? 0 } };
      });

      return new Response(JSON.stringify(result), {
        status: 200, headers: { 'Content-Type': 'application/json' },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Internal error';
      return new Response(JSON.stringify({ error: msg }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }
  })
);