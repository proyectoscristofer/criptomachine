/// <reference lib="deno.ns" />
// requestWithdrawal — solicita un retiro de MCM.
// Equivalente a la Cloud Function requestWithdrawal de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { transaction } from '../_shared/db.ts';

const MIN_WITHDRAW_MCM = 15;
const MAX_WITHDRAW_MCM = 50000;
const WITHDRAW_FEE_RATE = 0.1;
const WITHDRAW_PROCESSING_MS = 0;
const WITHDRAW_NEW_ACCOUNT_LOCK_DAYS = 3;
const WITHDRAW_NEW_ACCOUNT_LOCK_MS = WITHDRAW_NEW_ACCOUNT_LOCK_DAYS * 24 * 60 * 60 * 1000;
const WITHDRAW_MAX_PER_WINDOW = 3;
const WITHDRAW_WINDOW_DAYS = 7;
const WITHDRAW_WINDOW_MS = WITHDRAW_WINDOW_DAYS * 24 * 60 * 60 * 1000;
const MAX_DAILY_WITHDRAW_MCM = 800;
const WITHDRAW_DAILY_WINDOW_MS = 24 * 60 * 60 * 1000;
const WITHDRAW_DAILY_LIMIT_MESSAGE =
  'No se pudo procesar el retiro en este momento. Inténtalo más tarde.';

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
function calcWithdrawFee(amountMcm: number): number {
  return round2(amountMcm * WITHDRAW_FEE_RATE);
}
function calcWithdrawNet(amountMcm: number): number {
  return round2(amountMcm - calcWithdrawFee(amountMcm));
}
function normalizeWithdrawPin(pin: unknown): string {
  return String(pin ?? '').replace(/\D/g, '').slice(0, 6);
}
function hashWithdrawPin(pin: string): string {
  // Hash simple (en producción usar bcrypt/argon2)
  let hash = 0;
  for (let i = 0; i < pin.length; i++) {
    hash = ((hash << 5) - hash + pin.charCodeAt(i)) | 0;
  }
  return `pin_${Math.abs(hash)}_${pin.length}`;
}
function verifyWithdrawPin(pin: string, hash: string): boolean {
  return hashWithdrawPin(pin) === hash;
}
function isWithdrawalNetworkId(network: string): boolean {
  return network === 'BEP20' || network === 'BTC';
}
function validateWithdrawalAddress(network: string, address: string): boolean {
  if (network === 'BEP20') return /^0x[a-fA-F0-9]{40}$/.test(address);
  if (network === 'BTC') return /^(bc1|[13])[a-zA-HJ-NP-Z0-9]{25,62}$/.test(address);
  return false;
}

interface UserDoc {
  uid: string;
  balance: number;
  createdAt?: number;
  withdrawalsBlocked?: boolean;
  withdrawBypassNewAccountLock?: boolean;
  withdrawalAddress?: string;
  withdrawalNetwork?: string;
  withdrawPinHash?: string;
  [key: string]: unknown;
}

interface WithdrawalDoc {
  uid: string;
  amountMcm: number;
  feeMcm: number;
  netMcm: number;
  feeRate: number;
  status: string;
  balanceAfter: number;
  requestedAt: number;
  processAt: number;
  payoutNetwork?: string;
  payoutAddress?: string;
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
    const amountMcm = round2(Number(body.amountMcm));
    const pin = normalizeWithdrawPin(body.pin);

    if (!pin) {
      return new Response(JSON.stringify({ error: 'Introduce tu PIN de retiro de 6 dígitos.' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }
    if (!Number.isFinite(amountMcm) || amountMcm < MIN_WITHDRAW_MCM) {
      return new Response(
        JSON.stringify({ error: `El retiro mínimo es ${MIN_WITHDRAW_MCM} MCM ($${MIN_WITHDRAW_MCM} USD).` }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }
    if (amountMcm > MAX_WITHDRAW_MCM) {
      return new Response(
        JSON.stringify({ error: `El retiro máximo es ${MAX_WITHDRAW_MCM.toLocaleString()} MCM.` }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const feeMcm = calcWithdrawFee(amountMcm);
    const netMcm = calcWithdrawNet(amountMcm);
    if (netMcm <= 0) {
      return new Response(JSON.stringify({ error: 'Monto neto inválido tras comisión.' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }

    const now = Date.now();
    const processAt = now + WITHDRAW_PROCESSING_MS;

    try {
      const result = await transaction(async (exec) => {
        const userRows = await exec('SELECT data FROM public.users WHERE id = $1', [user.uid]);
        if (userRows.length === 0) throw new Error('Usuario no encontrado');
        const userData = userRows[0].data as unknown as UserDoc;

        const pinUpdates: { withdrawPinHash?: string; withdrawPinSetAt?: number } = {};
        if (!userData.withdrawPinHash) {
          pinUpdates.withdrawPinHash = hashWithdrawPin(pin);
          pinUpdates.withdrawPinSetAt = now;
        } else if (!verifyWithdrawPin(pin, userData.withdrawPinHash)) {
          throw new Error('PIN de retiro incorrecto.');
        }

        // Bloqueo de cuenta nueva
        if (userData.withdrawalsBlocked) {
          throw new Error('Los retiros están bloqueados para esta cuenta.');
        }
        const createdAt = userData.createdAt ?? 0;
        const unlockAt = createdAt + WITHDRAW_NEW_ACCOUNT_LOCK_MS;
        if (!userData.withdrawBypassNewAccountLock && now < unlockAt) {
          const daysRemaining = Math.ceil((unlockAt - now) / (24 * 60 * 60 * 1000));
          throw new Error(
            `Las cuentas nuevas pueden retirar tras ${WITHDRAW_NEW_ACCOUNT_LOCK_DAYS} días. Te faltan ${daysRemaining} día(s).`
          );
        }

        if ((userData.balance ?? 0) < amountMcm) {
          throw new Error('Saldo insuficiente para este retiro.');
        }

        // Límite de ventana
        const windowStart = now - WITHDRAW_WINDOW_MS;
        const recentRows = await exec(
          "SELECT data FROM public.withdrawals WHERE data->>'uid' = $1 AND data->>'requestedAt' >= $2",
          [user.uid, String(windowStart)]
        );
        const recent = recentRows.map((r) => r.data as unknown as WithdrawalDoc);
        const inWindow = recent.filter((w) =>
          ['pending', 'processing', 'completed'].includes(w.status)
        );
        if (inWindow.length >= WITHDRAW_MAX_PER_WINDOW) {
          const oldest = Math.min(...inWindow.map((w) => w.requestedAt));
          const nextDate = new Date(oldest + WITHDRAW_WINDOW_MS).toISOString().slice(0, 10);
          throw new Error(
            `Límite de retiros alcanzado (${WITHDRAW_MAX_PER_WINDOW} cada ${WITHDRAW_WINDOW_DAYS} días). Próximo disponible: ${nextDate}.`
          );
        }

        // Tope diario
        const dayStart = now - WITHDRAW_DAILY_WINDOW_MS;
        const dailyTotal = inWindow
          .filter((w) => w.requestedAt >= dayStart)
          .reduce((s, w) => round2(s + w.amountMcm), 0);
        if (round2(dailyTotal + amountMcm) > MAX_DAILY_WITHDRAW_MCM) {
          throw new Error(WITHDRAW_DAILY_LIMIT_MESSAGE);
        }

        // Dirección de retiro
        const payoutNetwork = userData.withdrawalNetwork;
        const payoutAddress = userData.withdrawalAddress?.trim();
        if (
          !payoutNetwork || !payoutAddress ||
          !isWithdrawalNetworkId(payoutNetwork) ||
          !validateWithdrawalAddress(payoutNetwork, payoutAddress)
        ) {
          throw new Error(
            'Configura una dirección de retiro válida en tu cuenta antes de retirar.'
          );
        }

        const newBalance = round2((userData.balance ?? 0) - amountMcm);
        const withdrawal: WithdrawalDoc = {
          uid: user.uid,
          amountMcm,
          feeMcm,
          netMcm,
          feeRate: WITHDRAW_FEE_RATE,
          status: 'pending',
          balanceAfter: newBalance,
          requestedAt: now,
          processAt,
          payoutNetwork,
          payoutAddress,
          createdAt: now,
          updatedAt: now,
        };

        const withdrawalId = crypto.randomUUID();
        await exec(
          `INSERT INTO public.withdrawals (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [withdrawalId, JSON.stringify(withdrawal)]
        );
        await exec(
          `INSERT INTO public.users (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [user.uid, JSON.stringify({
            ...userData,
            balance: newBalance,
            ...pinUpdates,
            updatedAt: now,
          })]
        );

        return {
          success: true,
          message: 'Retiro solicitado',
          data: { withdrawalId, amountMcm, feeMcm, netMcm, newBalance, status: 'pending' },
        };
      });

      return new Response(JSON.stringify(result), {
        status: 200, headers: { 'Content-Type': 'application/json' },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error interno';
      const status = msg.includes('no encontrado') ? 404
        : msg.includes('PIN') || msg.includes('mínimo') || msg.includes('máximo') ? 400
        : 400;
      return new Response(JSON.stringify({ error: msg }), {
        status, headers: { 'Content-Type': 'application/json' },
      });
    }
  })
);
