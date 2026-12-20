/// <reference lib="deno.ns" />
// syncCryptoDeposit — sincroniza el estado de un depósito con PayKassa.
// Equivalente a la Cloud Function syncCryptoDeposit de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { transaction } from '../_shared/db.ts';
import { getPaykassaTxIds } from '../_shared/paykassa.ts';

const CREDIT_PAYMENT_STATUSES = new Set(['yes']);

interface CryptoDepositDoc {
  uid: string;
  paymentId: string;
  orderId: string;
  paymentStatus: string;
  credited: boolean;
  amountMcm: number;
  [key: string]: unknown;
}

interface UserDoc {
  uid: string;
  balance: number;
  hasRecharged?: boolean;
  totalDepositedMcm?: number;
  [key: string]: unknown;
}

async function creditDepositIfEligible(
  exec: (sql: string, params?: unknown[]) => Promise<Array<Record<string, unknown>>>,
  depositId: string,
  deposit: CryptoDepositDoc,
  paymentStatus: string
): Promise<boolean> {
  if (deposit.credited) return false;
  if (!CREDIT_PAYMENT_STATUSES.has(paymentStatus)) return false;

  const rows = await exec('SELECT data FROM public.crypto_deposits WHERE id = $1', [depositId]);
  if (rows.length === 0) return false;
  const fresh = rows[0].data as unknown as CryptoDepositDoc;
  if (fresh.credited) return false;

  const userRows = await exec('SELECT data FROM public.users WHERE id = $1', [deposit.uid]);
  if (userRows.length === 0) return false;
  const user = userRows[0].data as unknown as UserDoc;

  const newBalance = Math.round(((user.balance ?? 0) + deposit.amountMcm) * 100) / 100;
  await exec(
    `SELECT public.upsert_user($1, $2::jsonb)`,
    [deposit.uid, JSON.stringify({
      ...user,
      balance: newBalance,
      hasRecharged: true,
      totalDepositedMcm: Math.round(((user.totalDepositedMcm ?? 0) + deposit.amountMcm) * 100) / 100,
      updatedAt: Date.now(),
    })]
  );

  await exec(
    `INSERT INTO public.crypto_deposits (id, data) VALUES ($1, $2::jsonb)
     ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
    [depositId, JSON.stringify({ ...fresh, credited: true, creditedAt: Date.now(), paymentStatus, updatedAt: Date.now() })]
  );

  return true;
}

Deno.serve(
  withCors(async (req) => {
    if (req.method !== 'POST') {
      return new Response('Method not allowed', { status: 405 });
    }

    const userOrRes = requireUser(req);
    if (userOrRes instanceof Response) return userOrRes;
    const user = userOrRes as AuthUser;

    const body = await req.json().catch(() => ({}));
    const depositId = String(body.depositId ?? '');
    if (!depositId) {
      return new Response(JSON.stringify({ error: 'depositId requerido' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }

    try {
      const result = await transaction(async (exec) => {
        const rows = await exec('SELECT data FROM public.crypto_deposits WHERE id = $1', [depositId]);
        if (rows.length === 0) throw new Error('Depósito no encontrado');
        const deposit = rows[0].data as unknown as CryptoDepositDoc;

        if (deposit.uid !== user.uid) {
          throw new Error('No es tu depósito');
        }

        if (deposit.credited) {
          return {
            success: true,
            message: 'Ya acreditado',
            data: { credited: true, paymentStatus: deposit.paymentStatus },
          };
        }

        let paymentStatus = deposit.paymentStatus;
        try {
          const txMap = await getPaykassaTxIds([deposit.paymentId]);
          const txids = txMap?.[deposit.paymentId];
          if (Array.isArray(txids) && txids.length > 0) {
            paymentStatus = 'yes';
          }
        } catch (err) {
          console.warn('syncCryptoDeposit: getPaykassaTxIds failed', {
            paymentId: deposit.paymentId,
            msg: err instanceof Error ? err.message : String(err),
          });
        }

        await exec(
          `INSERT INTO public.crypto_deposits (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [depositId, JSON.stringify({ ...deposit, paymentStatus, updatedAt: Date.now() })]
        );

        const credited = await creditDepositIfEligible(exec, depositId, deposit, paymentStatus);

        const finalRows = await exec('SELECT data FROM public.crypto_deposits WHERE id = $1', [depositId]);
        const updated = finalRows.length > 0
          ? (finalRows[0].data as unknown as CryptoDepositDoc)
          : deposit;

        return {
          success: true,
          message: credited ? 'MCM acreditados' : 'Pago pendiente',
          data: { credited: updated.credited, paymentStatus: updated.paymentStatus },
        };
      });

      return new Response(JSON.stringify(result), {
        status: 200, headers: { 'Content-Type': 'application/json' },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Internal error';
      const status = /no encontrado/i.test(msg) ? 404 : /no es tu/i.test(msg) ? 403 : 500;
      return new Response(JSON.stringify({ error: msg }), {
        status, headers: { 'Content-Type': 'application/json' },
      });
    }
  })
);