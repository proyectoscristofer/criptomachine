/// <reference lib="deno.ns" />
// regenerateCryptoDeposit — regenera la dirección de un depósito crypto.
// Equivalente a la Cloud Function regenerateCryptoDeposit de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { transaction } from '../_shared/db.ts';
import { createPaykassaDeposit, PAYKASSA_SYSTEMS } from '../_shared/paykassa.ts';

const MCM_PER_USD = 1;
const DEPOSIT_EXPIRY_MS = 60 * 60 * 1000;
const MAX_DEPOSIT_USD = 5000;
const MIN_DEPOSIT_USD = 4;

const CRYPTO_PAY_CURRENCIES: Record<string, { systemId: number; currency: string; label: string; network: string }> = {
  USDT_BSC: { systemId: PAYKASSA_SYSTEMS.BSC_BEP20, currency: 'USDT', label: 'USDT (BSC)', network: 'BSC' },
  BTC: { systemId: PAYKASSA_SYSTEMS.BTC, currency: 'BTC', label: 'Bitcoin (BTC)', network: 'BTC' },
};

const FAILED_PAYMENT_STATUSES = new Set(['error', 'cancelled', 'expired', 'cancelled duplicate']);

interface CryptoDepositDoc {
  uid: string;
  orderId: string;
  asset: string;
  payCurrency: string;
  network: string;
  amountUsd: number;
  amountMcm: number;
  payAmount: number;
  payAddress: string;
  paymentId: string;
  paymentStatus: string;
  credited: boolean;
  invoiceUrl?: string;
  provider: string;
  expiresAt: number;
  createdAt: number;
  updatedAt: number;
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

    const body = await req.json().catch(() => ({}));
    const depositId = String(body.depositId ?? '').trim();
    if (!depositId) {
      return new Response(JSON.stringify({ error: 'depositId requerido' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }

    try {
      const result = await transaction(async (exec) => {
        const rows = await exec('SELECT data FROM public.crypto_deposits WHERE id = $1', [depositId]);
        if (rows.length === 0) throw new Error('Depósito no encontrado');
        const oldDeposit = rows[0].data as unknown as CryptoDepositDoc;

        if (oldDeposit.uid !== user.uid) {
          throw new Error('No es tu depósito');
        }
        if (oldDeposit.credited) {
          throw new Error('El depósito ya fue acreditado.');
        }
        if (FAILED_PAYMENT_STATUSES.has(oldDeposit.paymentStatus) && oldDeposit.paymentStatus !== 'new') {
          throw new Error('Este depósito ya no está activo.');
        }

        const nextAsset = body.asset ? String(body.asset) : oldDeposit.asset;
        const nextAmountUsd = body.amountUsd !== undefined ? Number(body.amountUsd) : oldDeposit.amountUsd;

        if (!nextAsset || !CRYPTO_PAY_CURRENCIES[nextAsset]) {
          throw new Error('Activo inválido. Usa USDT BSC o BTC.');
        }
        if (!Number.isFinite(nextAmountUsd) || nextAmountUsd < MIN_DEPOSIT_USD || nextAmountUsd > MAX_DEPOSIT_USD) {
          throw new Error(`El monto debe estar entre $${MIN_DEPOSIT_USD} y $${MAX_DEPOSIT_USD} USD.`);
        }

        const cfg = CRYPTO_PAY_CURRENCIES[nextAsset];
        const orderId = `mcm-${user.uid.slice(0, 8)}-${Date.now()}`;
        const amountMcm = Math.round(nextAmountUsd * MCM_PER_USD * 100) / 100;
        const now = Date.now();

        const payment = await createPaykassaDeposit({
          systemId: cfg.systemId,
          currency: cfg.currency,
          orderId,
          amountUsd: nextAmountUsd,
        });
        if (!payment.wallet?.trim()) {
          throw new Error('El proveedor no devolvió dirección de pago. Inténtalo de nuevo.');
        }

        const newDepositId = crypto.randomUUID();
        const deposit: CryptoDepositDoc = {
          uid: user.uid,
          orderId,
          asset: nextAsset,
          payCurrency: cfg.currency,
          network: cfg.network,
          amountUsd: nextAmountUsd,
          amountMcm,
          payAmount: Number(payment.amount ?? 0),
          payAddress: payment.wallet.trim(),
          paymentId: payment.invoice,
          paymentStatus: 'new',
          credited: false,
          invoiceUrl: payment.url,
          provider: 'paykassa',
          expiresAt: now + DEPOSIT_EXPIRY_MS,
          createdAt: now,
          updatedAt: now,
          replacesDepositId: depositId,
        };

        await exec(
          `INSERT INTO public.crypto_deposits (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [newDepositId, JSON.stringify(deposit)]
        );

        // Cancelar el depósito anterior
        await exec(
          `INSERT INTO public.crypto_deposits (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [depositId, JSON.stringify({
            ...oldDeposit,
            paymentStatus: 'cancelled',
            cancelledAt: now,
            replacedByDepositId: newDepositId,
            updatedAt: now,
          })]
        );

        return {
          success: true,
          message: 'Pago regenerado',
          data: {
            depositId: newDepositId,
            cancelledDepositId: depositId,
            provider: 'paykassa',
            ...deposit,
          },
        };
      });

      return new Response(JSON.stringify(result), {
        status: 200, headers: { 'Content-Type': 'application/json' },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Internal error';
      const status = /no encontrado/i.test(msg) ? 404 : /no es tu|ya fue|ya no est/i.test(msg) ? 409 : 400;
      return new Response(JSON.stringify({ error: msg }), {
        status, headers: { 'Content-Type': 'application/json' },
      });
    }
  })
);