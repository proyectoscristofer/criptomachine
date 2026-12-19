/// <reference lib="deno.ns" />
// createCryptoDeposit — crea un depósito crypto (PayKassa SCI).
// Equivalente a la Cloud Function createCryptoDeposit de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { transaction } from '../_shared/db.ts';
import { createPaykassaDeposit, PAYKASSA_SYSTEMS } from '../_shared/paykassa.ts';

const MIN_DEPOSIT_USD = 4;
const MAX_DEPOSIT_USD = 5000;
const DEPOSIT_EXPIRY_MS = 60 * 60 * 1000;
const MCM_PER_USD = 1;
const MAX_ACTIVE_CRYPTO_DEPOSITS = 1;

const CRYPTO_PAY_CURRENCIES: Record<string, { systemId: number; currency: string; label: string; network: string }> = {
  USDT_BSC: { systemId: PAYKASSA_SYSTEMS.BSC_BEP20, currency: 'USDT', label: 'USDT (BSC)', network: 'BSC' },
  BTC: { systemId: PAYKASSA_SYSTEMS.BTC, currency: 'BTC', label: 'Bitcoin (BTC)', network: 'BTC' },
};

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
    const asset = String(body.asset ?? '');
    const amountUsd = Number(body.amountUsd);

    if (!asset || !CRYPTO_PAY_CURRENCIES[asset]) {
      return new Response(JSON.stringify({ error: 'Activo inválido. Usa USDT BSC o BTC.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (!Number.isFinite(amountUsd) || amountUsd < MIN_DEPOSIT_USD || amountUsd > MAX_DEPOSIT_USD) {
      return new Response(
        JSON.stringify({ error: `El monto debe estar entre $${MIN_DEPOSIT_USD} y $${MAX_DEPOSIT_USD} USD.` }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const cfg = CRYPTO_PAY_CURRENCIES[asset];
    const orderId = `mcm-${user.uid.slice(0, 8)}-${Date.now()}`;
    const amountMcm = Math.round(amountUsd * MCM_PER_USD * 100) / 100;
    const now = Date.now();

    try {
      // Verificar depósitos activos
      const activeRows = await transaction(async (exec) => {
        const rows = await exec(
          "SELECT data FROM public.crypto_deposits WHERE data->>'uid' = $1 AND data->>'credited' = 'false'",
          [user.uid]
        );
        return rows;
      });
      const activeCount = activeRows.filter((r) => {
        const d = r.data as unknown as CryptoDepositDoc;
        return d.expiresAt > now && !['error', 'cancelled', 'expired'].includes(d.paymentStatus);
      }).length;
      if (activeCount >= MAX_ACTIVE_CRYPTO_DEPOSITS) {
        return new Response(
          JSON.stringify({ error: 'Ya tienes un depósito pendiente. Complétalo o regenera el pago desde el banco.' }),
          { status: 409, headers: { 'Content-Type': 'application/json' } }
        );
      }

      // Crear depósito en PayKassa
      const payment = await createPaykassaDeposit({
        systemId: cfg.systemId,
        currency: cfg.currency,
        orderId,
        amountUsd,
      });

      if (!payment.wallet?.trim()) {
        throw new Error('El proveedor no devolvió dirección de pago. Inténtalo de nuevo.');
      }

      const deposit: CryptoDepositDoc = {
        uid: user.uid,
        orderId,
        asset,
        payCurrency: cfg.currency,
        network: cfg.network,
        amountUsd,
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
      };

      const depositId = crypto.randomUUID();
      await transaction(async (exec) => {
        await exec(
          `INSERT INTO public.crypto_deposits (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [depositId, JSON.stringify(deposit)]
        );
      });

      return new Response(
        JSON.stringify({
          success: true,
          message: 'Depósito creado',
          data: { depositId, provider: 'paykassa', ...deposit },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error del proveedor de pagos';
      const status = /too small|minimum amount/i.test(msg) ? 400 : 502;
      return new Response(JSON.stringify({ error: msg }), {
        status,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  })
);
