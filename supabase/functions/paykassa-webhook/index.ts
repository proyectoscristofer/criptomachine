/// <reference lib="deno.ns" />
// paykassaWebhook — recibe IPNs de PayKassa y acredita depósitos.
// Equivalente a la Cloud Function paykassaPaymentWebhook de Firebase.
// URL: https://<ref>.functions.supabase.co/paykassa-webhook

import { withCors } from '../_shared/auth.ts';
import { transaction } from '../_shared/db.ts';
import { confirmPaykassaOrder, confirmPaykassaTransaction } from '../_shared/paykassa.ts';

interface CryptoDepositDoc {
  uid: string;
  orderId: string;
  amountUsd: number;
  amountMcm: number;
  paymentId: string;
  paymentStatus: string;
  credited: boolean;
  [key: string]: unknown;
}

interface UserDoc {
  uid: string;
  balance: number;
  hasRecharged?: boolean;
  totalDepositedMcm?: number;
  referrerId?: string;
  coupons?: number;
  [key: string]: unknown;
}

const CREDIT_PAYMENT_STATUSES = new Set(['yes']);

async function creditDepositIfEligible(
  exec: (sql: string, params?: unknown[]) => Promise<Array<Record<string, unknown>>>,
  depositId: string,
  deposit: CryptoDepositDoc,
  paymentStatus: string
): Promise<boolean> {
  if (deposit.credited) return false;
  if (!CREDIT_PAYMENT_STATUSES.has(paymentStatus)) return false;

  // Releer dentro de la transacción para evitar doble crédito
  const rows = await exec('SELECT data FROM public.crypto_deposits WHERE id = $1', [depositId]);
  if (rows.length === 0) return false;
  const fresh = rows[0].data as unknown as CryptoDepositDoc;
  if (fresh.credited) return false;

  const userRows = await exec('SELECT data FROM public.users WHERE id = $1', [deposit.uid]);
  if (userRows.length === 0) return false;
  const user = userRows[0].data as unknown as UserDoc;

  const newBalance = Math.round(((user.balance ?? 0) + deposit.amountMcm) * 100) / 100;
  const userUpdates: Record<string, unknown> = {
    ...user,
    balance: newBalance,
    hasRecharged: true,
    totalDepositedMcm: Math.round(((user.totalDepositedMcm ?? 0) + deposit.amountMcm) * 100) / 100,
    updatedAt: Date.now(),
  };

  await exec(
    `INSERT INTO public.users (id, data) VALUES ($1, $2::jsonb)
     ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
    [deposit.uid, JSON.stringify(userUpdates)]
  );

  const depositUpdates: Record<string, unknown> = {
    ...fresh,
    credited: true,
    creditedAt: Date.now(),
    paymentStatus,
    updatedAt: Date.now(),
  };
  await exec(
    `INSERT INTO public.crypto_deposits (id, data) VALUES ($1, $2::jsonb)
     ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
    [depositId, JSON.stringify(depositUpdates)]
  );

  return true;
}

Deno.serve(
  withCors(async (req) => {
    if (req.method !== 'POST') {
      return new Response('Method not allowed', { status: 405 });
    }

    const body = await req.json().catch(() => ({}));
    const privateHash = String(body.private_hash ?? '').trim();
    const ipnType = String(body.type ?? '').trim();

    if (!privateHash) {
      return new Response('Missing private_hash', { status: 400 });
    }

    try {
      let orderId = '';
      let paymentId = '';
      let paymentStatus = 'no';

      if (ipnType === 'sci_confirm_order') {
        const order = await confirmPaykassaOrder(privateHash);
        orderId = String(order.order_id ?? '');
        paymentId = String(order.transaction ?? '');
        paymentStatus = 'yes';
      } else {
        const tx = await confirmPaykassaTransaction(privateHash);
        orderId = String(tx.order_id ?? '');
        paymentId = String(tx.transaction ?? '');
        paymentStatus = String(tx.status ?? 'no');
      }

      if (paymentId || orderId) {
        await transaction(async (exec) => {
          // Buscar depósito por paymentId o orderId
          let rows = await exec(
            "SELECT id, data FROM public.crypto_deposits WHERE data->>'paymentId' = $1 LIMIT 1",
            [paymentId]
          );
          if (rows.length === 0 && orderId) {
            rows = await exec(
              "SELECT id, data FROM public.crypto_deposits WHERE data->>'orderId' = $1 LIMIT 1",
              [orderId]
            );
          }
          if (rows.length === 0) {
            console.warn('IPN: deposit not found', { paymentId, orderId });
            return;
          }
          const depositId = String(rows[0].id);
          const deposit = rows[0].data as unknown as CryptoDepositDoc;

          await exec(
            `INSERT INTO public.crypto_deposits (id, data) VALUES ($1, $2::jsonb)
             ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
            [depositId, JSON.stringify({ ...deposit, paymentStatus, updatedAt: Date.now() })]
          );

          await creditDepositIfEligible(exec, depositId, deposit, paymentStatus);
        });
      }

      // PayKassa espera "<order_id>|success" para no reintentar
      return new Response(`${orderId}|success`, { status: 200 });
    } catch (err) {
      console.error('PayKassa webhook error:', err);
      return new Response('Error', { status: 500 });
    }
  })
);
