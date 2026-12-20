/// <reference lib="deno.ns" />
// adminSimulateTelegramDeposit — simula un depósito de Telegram (admin).
// Equivalente a la Cloud Function adminSimulateTelegramDeposit de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { requireAdmin } from '../_shared/admin.ts';
import { transaction } from '../_shared/db.ts';

const MAX_SIMULATE_TELEGRAM_MCM = 100_000;

interface UserDoc {
  uid: string;
  balance: number;
  hasRecharged?: boolean;
  totalDepositedMcm?: number;
  referrerId?: string;
  coupons?: number;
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
    const uid = String(body.uid ?? '').trim();
    const amountUsd = Number(body.amountUsd ?? body.amountMcm ?? 50);
    const amountMcm = Number(body.amountMcm ?? amountUsd);
    const asset = String(body.asset ?? 'USDT_BSC').trim();

    if (!uid) {
      return new Response(JSON.stringify({ error: 'uid required' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }
    if (!Number.isFinite(amountMcm) || amountMcm <= 0 || amountMcm > MAX_SIMULATE_TELEGRAM_MCM) {
      return new Response(JSON.stringify({ error: 'Invalid amount' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }

    try {
      await transaction(async (exec) => {
        const rows = await exec('SELECT data FROM public.users WHERE id = $1', [uid]);
        if (rows.length === 0) throw new Error('User not found');
        const userData = rows[0].data as unknown as UserDoc;

        const mcm = round2(amountMcm);
        const now = Date.now();
        const newBalance = round2((userData.balance ?? 0) + mcm);

        await exec(
          `SELECT public.upsert_user($1, $2::jsonb)`,
          [uid, JSON.stringify({
            ...userData,
            balance: newBalance,
            hasRecharged: true,
            totalDepositedMcm: round2((userData.totalDepositedMcm ?? 0) + mcm),
            updatedAt: now,
          })]
        );

        // Registrar depósito simulado
        const deposit = {
          uid,
          orderId: `sim-${now}`,
          asset,
          payCurrency: asset,
          network: asset === 'BTC' ? 'BTC' : 'BSC',
          amountUsd: round2(amountUsd),
          amountMcm: mcm,
          payAmount: mcm,
          payAddress: 'simulated',
          paymentId: `sim-dep-${now}`,
          paymentStatus: 'yes',
          credited: true,
          creditedAt: now,
          provider: 'paykassa',
          simulated: true,
          expiresAt: now,
          createdAt: now,
          updatedAt: now,
        };
        await exec(
          `INSERT INTO public.crypto_deposits (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [crypto.randomUUID(), JSON.stringify(deposit)]
        );
      });

      return new Response(
        JSON.stringify({ success: true, message: 'Telegram deposit simulation sent' }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Internal error';
      return new Response(JSON.stringify({ error: msg }), {
        status: msg.includes('not found') ? 404 : 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  })
);