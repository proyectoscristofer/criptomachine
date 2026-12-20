/// <reference lib="deno.ns" />
// getWithdrawalConfig — configuración de retiros para el usuario.
// Equivalente a la Cloud Function getWithdrawalConfig de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { query } from '../_shared/db.ts';

const MIN_WITHDRAW_MCM = 15;
const MAX_WITHDRAW_MCM = 50000;
const WITHDRAW_FEE_RATE = 0.1;
const WITHDRAW_PROCESSING_MS = 0;
const WITHDRAW_NEW_ACCOUNT_LOCK_DAYS = 3;
const WITHDRAW_NEW_ACCOUNT_LOCK_MS = WITHDRAW_NEW_ACCOUNT_LOCK_DAYS * 24 * 60 * 60 * 1000;
const MAX_DAILY_WITHDRAW_MCM = 800;
const WITHDRAW_MAX_PER_WINDOW = 3;
const WITHDRAW_WINDOW_DAYS = 7;
const WITHDRAW_WINDOW_MS = WITHDRAW_WINDOW_DAYS * 24 * 60 * 60 * 1000;

interface UserDoc {
  createdAt?: number;
  withdrawalsBlocked?: boolean;
  withdrawBypassNewAccountLock?: boolean;
  withdrawPinHash?: string;
  [key: string]: unknown;
}

interface WithdrawalDoc {
  requestedAt: number;
  status: string;
  [key: string]: unknown;
}

function countsTowardLimit(status: string): boolean {
  return status === 'pending' || status === 'processing' || status === 'completed';
}

function getLockStatus(
  createdAt: number | undefined,
  now: number
): { allowed: boolean; unlockAt: number; daysRemaining: number } {
  if (!createdAt || !Number.isFinite(createdAt)) {
    return { allowed: true, unlockAt: now, daysRemaining: 0 };
  }
  const unlockAt = createdAt + WITHDRAW_NEW_ACCOUNT_LOCK_MS;
  if (now >= unlockAt) {
    return { allowed: true, unlockAt, daysRemaining: 0 };
  }
  const daysRemaining = Math.ceil((unlockAt - now) / (24 * 60 * 60 * 1000));
  return { allowed: false, unlockAt, daysRemaining };
}

function resolveEligibility(
  user: UserDoc,
  now: number
): { allowed: boolean; lock: { allowed: boolean; unlockAt: number; daysRemaining: number }; withdrawalsBlocked: boolean; bypassNewAccountLock: boolean } {
  const lock = getLockStatus(user.createdAt, now);
  const withdrawalsBlocked = user.withdrawalsBlocked === true;
  const bypassNewAccountLock = user.withdrawBypassNewAccountLock === true;
  const allowed = !withdrawalsBlocked && (bypassNewAccountLock || lock.allowed);
  return { allowed, lock, withdrawalsBlocked, bypassNewAccountLock };
}

Deno.serve(
  withCors(async (req) => {
    if (req.method !== 'POST' && req.method !== 'GET') {
      return new Response('Method not allowed', { status: 405 });
    }

    const userOrRes = requireUser(req);
    if (userOrRes instanceof Response) return userOrRes;
    const user = userOrRes as AuthUser;

    try {
      const now = Date.now();
      const userRows = await query<{ data: UserDoc }>('SELECT data FROM public.users WHERE id = $1', [user.uid]);
      const userData = userRows.length > 0 ? userRows[0].data : {};

      const eligibility = resolveEligibility(userData, now);

      const windowStart = now - WITHDRAW_WINDOW_MS;
      const recentRows = await query<{ data: WithdrawalDoc }>(
        "SELECT data FROM public.withdrawals WHERE data->>'uid' = $1 AND (data->>'requestedAt')::bigint >= $2",
        [user.uid, String(windowStart)]
      );
      const inWindow = recentRows.map((r) => r.data).filter((w) => countsTowardLimit(w.status));
      const withdrawCount = inWindow.length;
      const withdrawAllowed = withdrawCount < WITHDRAW_MAX_PER_WINDOW;
      const oldest = inWindow.length > 0 ? Math.min(...inWindow.map((w) => w.requestedAt)) : 0;
      const withdrawNextAvailableAt = withdrawAllowed ? null : oldest + WITHDRAW_WINDOW_MS;

      return new Response(
        JSON.stringify({
          success: true,
          message: 'OK',
          data: {
            minWithdrawMcm: MIN_WITHDRAW_MCM,
            feeRate: WITHDRAW_FEE_RATE,
            processingMs: WITHDRAW_PROCESSING_MS,
            maxWithdrawMcm: MAX_WITHDRAW_MCM,
            dailyLimitMcm: MAX_DAILY_WITHDRAW_MCM,
            newAccountLockMs: WITHDRAW_NEW_ACCOUNT_LOCK_MS,
            withdrawAllowed: eligibility.allowed && withdrawAllowed,
            withdrawUnlockAt: eligibility.lock.unlockAt,
            withdrawDaysRemaining: eligibility.lock.daysRemaining,
            withdrawalsBlocked: eligibility.withdrawalsBlocked,
            bypassNewAccountLock: eligibility.bypassNewAccountLock,
            withdrawLimit: WITHDRAW_MAX_PER_WINDOW,
            withdrawWindowDays: WITHDRAW_WINDOW_DAYS,
            withdrawCountInWindow: withdrawCount,
            withdrawNextAvailableAt,
            hasWithdrawPin: Boolean(userData.withdrawPinHash),
          },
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