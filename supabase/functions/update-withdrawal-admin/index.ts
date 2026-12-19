/// <reference lib="deno.ns" />
// updateWithdrawalAdmin — edita un retiro (solo admin).
// Equivalente a la Cloud Function updateWithdrawalAdmin de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { requireAdmin } from '../_shared/admin.ts';
import { transaction } from '../_shared/db.ts';

const MIN_WITHDRAW_MCM = 15;
const WITHDRAW_FEE_RATE = 0.1;

interface WithdrawalDoc {
  uid: string;
  amountMcm: number;
  feeMcm: number;
  netMcm: number;
  status: string;
  balanceAfter: number;
  requestedAt: number;
  processAt: number;
  completedAt?: number;
  refundedAt?: number;
  payoutRetryAt?: number;
  [key: string]: unknown;
}

interface UserDoc {
  uid: string;
  balance: number;
  [key: string]: unknown;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
function calcWithdrawFee(amountMcm: number): number {
  return round2(amountMcm * WITHDRAW_FEE_RATE);
}
function calcWithdrawNet(amountMcm: number): number {
  return round2(amountMcm - calcWithdrawFee(amountMcm));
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
    const amountMcm = round2(Number(body.amountMcm));
    const requestedAt = Number(body.requestedAt);

    if (!withdrawalId) {
      return new Response(JSON.stringify({ error: 'withdrawalId required' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }
    if (!Number.isFinite(amountMcm) || amountMcm < MIN_WITHDRAW_MCM) {
      return new Response(
        JSON.stringify({ error: `El monto mínimo es ${MIN_WITHDRAW_MCM} MCM` }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }
    if (!Number.isFinite(requestedAt) || requestedAt <= 0) {
      return new Response(JSON.stringify({ error: 'requestedAt inválido' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }

    const feeMcm = calcWithdrawFee(amountMcm);
    const netMcm = calcWithdrawNet(amountMcm);
    if (netMcm <= 0) {
      return new Response(JSON.stringify({ error: 'Monto neto inválido tras comisión' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }

    try {
      const result = await transaction(async (exec) => {
        const rows = await exec('SELECT data FROM public.withdrawals WHERE id = $1', [withdrawalId]);
        if (rows.length === 0) throw new Error('Retiro no encontrado');
        const withdrawal = rows[0].data as unknown as WithdrawalDoc;

        const amountDelta = round2(withdrawal.amountMcm - amountMcm);
        const timeDelta = requestedAt - withdrawal.requestedAt;
        const affectsBalance =
          (withdrawal.status === 'pending' || withdrawal.status === 'processing') &&
          withdrawal.refundedAt == null;

        const now = Date.now();
        const withdrawalUpdate: Record<string, unknown> = {
          ...withdrawal,
          amountMcm,
          feeMcm,
          netMcm,
          requestedAt,
          processAt: withdrawal.processAt + timeDelta,
          balanceAfter: round2(withdrawal.balanceAfter + amountDelta),
          updatedAt: now,
          adminEditedAt: now,
          adminEditedBy: user.uid,
        };
        if (withdrawal.completedAt != null) withdrawalUpdate.completedAt = withdrawal.completedAt + timeDelta;
        if (withdrawal.refundedAt != null) withdrawalUpdate.refundedAt = withdrawal.refundedAt + timeDelta;
        if (withdrawal.payoutRetryAt != null) withdrawalUpdate.payoutRetryAt = withdrawal.payoutRetryAt + timeDelta;

        await exec(
          `INSERT INTO public.withdrawals (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [withdrawalId, JSON.stringify(withdrawalUpdate)]
        );

        let newBalance: number | null = null;
        if (affectsBalance && amountDelta !== 0) {
          const userRows = await exec('SELECT data FROM public.users WHERE id = $1', [withdrawal.uid]);
          if (userRows.length === 0) throw new Error('Usuario no encontrado');
          const userData = userRows[0].data as unknown as UserDoc;
          const balance = userData.balance ?? 0;
          if (amountDelta < 0 && balance < Math.abs(amountDelta)) {
            throw new Error('Saldo insuficiente para aumentar el monto del retiro');
          }
          newBalance = round2(balance + amountDelta);
          await exec(
            `INSERT INTO public.users (id, data) VALUES ($1, $2::jsonb)
             ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
            [withdrawal.uid, JSON.stringify({ ...userData, balance: newBalance, updatedAt: now })]
          );
        }

        return { success: true, message: 'Retiro actualizado', data: { withdrawalId, newBalance } };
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
