/// <reference lib="deno.ns" />
// processPendingWithdrawals — cron que procesa retiros pendientes vía PayKassa.
// Equivalente a la Cloud Function processPendingWithdrawals (onSchedule) de Firebase.

import { withCors } from '../_shared/auth.ts';
import { query, transaction } from '../_shared/db.ts';
import { createPaykassaPayout, PAYKASSA_SYSTEMS } from '../_shared/paykassa.ts';

interface WithdrawalDoc {
  uid: string;
  amountMcm: number;
  feeMcm: number;
  netMcm: number;
  status: string;
  requestedAt: number;
  processAt: number;
  payoutNetwork?: string;
  payoutAddress?: string;
  payoutStatus?: string;
  payoutTxHash?: string;
  failureReason?: string;
  [key: string]: unknown;
}

const NETWORK_SYSTEM: Record<string, number> = {
  BEP20: PAYKASSA_SYSTEMS.BSC_BEP20,
  BTC: PAYKASSA_SYSTEMS.BTC,
};

const NETWORK_CURRENCY: Record<string, string> = {
  BEP20: 'USDT',
  BTC: 'BTC',
};

Deno.serve(
  withCors(async (req) => {
    if (req.method !== 'POST' && req.method !== 'GET') {
      return new Response('Method not allowed', { status: 405 });
    }

    const authHeader = req.headers.get('authorization') ?? '';
    const cronSecret = Deno.env.get('CRON_SECRET') ?? '';
    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return new Response('Unauthorized', { status: 401 });
    }

    try {
      const rows = await query<{ id: string; data: WithdrawalDoc }>(
        "SELECT id, data FROM public.withdrawals WHERE data->>'status' = 'pending' AND (data->>'processAt')::bigint <= $1",
        [Date.now()]
      );

      let processed = 0;
      let paid = 0;
      let failed = 0;

      for (const row of rows) {
        const withdrawalId = String(row.id);
        const w = row.data;

        try {
          const network = w.payoutNetwork ?? '';
          const address = w.payoutAddress ?? '';
          const systemId = NETWORK_SYSTEM[network];
          const currency = NETWORK_CURRENCY[network];

          if (!systemId || !currency || !address) {
            throw new Error('Configuración de payout inválida');
          }

          // 1 MCM = 1 USD; convertir a crypto
          const amountUsd = w.netMcm;
          const payout = await createPaykassaPayout({
            systemId,
            currency,
            address,
            amountCrypto: amountUsd,
          });

          const now = Date.now();
          await transaction(async (exec) => {
            await exec(
              `INSERT INTO public.withdrawals (id, data) VALUES ($1, $2::jsonb)
               ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
              [withdrawalId, JSON.stringify({
                ...w,
                status: 'completed',
                payoutStatus: 'completed',
                payoutTxHash: payout.txid,
                completedAt: now,
                updatedAt: now,
              })]
            );
          });
          paid++;
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Payout failed';
          const now = Date.now();
          await transaction(async (exec) => {
            await exec(
              `INSERT INTO public.withdrawals (id, data) VALUES ($1, $2::jsonb)
               ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
              [withdrawalId, JSON.stringify({
                ...w,
                status: 'failed',
                failureReason: msg,
                updatedAt: now,
              })]
            );
          });
          failed++;
        }
        processed++;
      }

      return new Response(
        JSON.stringify({ success: true, data: { processed, paid, failed } }),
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
