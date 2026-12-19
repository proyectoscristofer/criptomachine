/** 1 MCM = 1 USD — reglas de retiro (espejo del backend) */
import i18n from '../i18n';
import type { Withdrawal } from '../types';

export const MIN_WITHDRAW_MCM = 15;
export const WITHDRAW_FEE_RATE = 0.1;
/** 0 = envío automático inmediato (sin espera de 2 h) */
export const WITHDRAW_PROCESSING_MS = 0;
/** Cuentas nuevas: retiros bloqueados durante 3 días desde el registro */
export const WITHDRAW_NEW_ACCOUNT_LOCK_DAYS = 3;
export const WITHDRAW_NEW_ACCOUNT_LOCK_MS =
  WITHDRAW_NEW_ACCOUNT_LOCK_DAYS * 24 * 60 * 60 * 1000;
/** Máximo de retiros por ventana móvil (rolling) */
export const WITHDRAW_MAX_PER_WINDOW = 3;
export const WITHDRAW_WINDOW_DAYS = 7;
export const WITHDRAW_WINDOW_MS = WITHDRAW_WINDOW_DAYS * 24 * 60 * 60 * 1000;
/** Modo local: plazo acortado para probar el flujo */
export const DEV_WITHDRAW_PROCESSING_MS = 15_000;

export type WithdrawCountableStatus = 'pending' | 'processing' | 'completed';

export function countsTowardWithdrawLimit(status: string): status is WithdrawCountableStatus {
  return status === 'pending' || status === 'processing' || status === 'completed';
}

export interface WithdrawRateLimitStatus {
  allowed: boolean;
  count: number;
  limit: number;
  windowDays: number;
  nextAvailableAt: number | null;
}

export function getWithdrawRateLimitStatus(
  withdrawals: Array<{ requestedAt: number; status: string }>,
  now = Date.now()
): WithdrawRateLimitStatus {
  const windowStart = now - WITHDRAW_WINDOW_MS;
  const inWindow = withdrawals.filter(
    (entry) =>
      entry.requestedAt >= windowStart && countsTowardWithdrawLimit(entry.status)
  );
  const count = inWindow.length;
  const allowed = count < WITHDRAW_MAX_PER_WINDOW;
  let nextAvailableAt: number | null = null;

  if (inWindow.length > 0) {
    const oldest = Math.min(...inWindow.map((entry) => entry.requestedAt));
    nextAvailableAt = oldest + WITHDRAW_WINDOW_MS;
  }

  return {
    allowed,
    count,
    limit: WITHDRAW_MAX_PER_WINDOW,
    windowDays: WITHDRAW_WINDOW_DAYS,
    nextAvailableAt: allowed ? null : nextAvailableAt,
  };
}

export interface WithdrawLockStatus {
  allowed: boolean;
  unlockAt: number;
  daysRemaining: number;
}

export function getWithdrawLockStatus(
  createdAt: number | undefined | null,
  now = Date.now()
): WithdrawLockStatus {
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

export type WithdrawBlockReason = 'withdrawals_blocked' | 'new_account_lock' | 'rate_limit';

export interface WithdrawEligibility {
  allowed: boolean;
  reason?: WithdrawBlockReason;
  lock: WithdrawLockStatus;
  bypassNewAccountLock: boolean;
  withdrawalsBlocked: boolean;
}

export function resolveWithdrawEligibility(
  user: {
    createdAt?: number | null;
    withdrawalsBlocked?: boolean;
    withdrawBypassNewAccountLock?: boolean;
  },
  now = Date.now()
): WithdrawEligibility {
  const lock = getWithdrawLockStatus(user.createdAt, now);
  const withdrawalsBlocked = user.withdrawalsBlocked === true;
  const bypassNewAccountLock = user.withdrawBypassNewAccountLock === true;

  if (withdrawalsBlocked) {
    return {
      allowed: false,
      reason: 'withdrawals_blocked',
      lock,
      bypassNewAccountLock,
      withdrawalsBlocked,
    };
  }

  if (!bypassNewAccountLock && !lock.allowed) {
    return {
      allowed: false,
      reason: 'new_account_lock',
      lock,
      bypassNewAccountLock,
      withdrawalsBlocked,
    };
  }

  return {
    allowed: true,
    lock,
    bypassNewAccountLock,
    withdrawalsBlocked,
  };
}

export function calcWithdrawFee(amountMcm: number): number {
  return Math.round(amountMcm * WITHDRAW_FEE_RATE * 100) / 100;
}

export function calcWithdrawNet(amountMcm: number): number {
  return Math.round((amountMcm - calcWithdrawFee(amountMcm)) * 100) / 100;
}

export function formatProcessingDelay(ms: number = WITHDRAW_PROCESSING_MS): string {
  if (ms <= 0) return i18n.t('withdraw.immediate');
  const hours = ms / (60 * 60 * 1000);
  if (hours >= 1) return `${hours} ${i18n.t('ui.common.hours')}`;
  return `${Math.round(ms / 60_000)} ${i18n.t('ui.common.minutes')}`;
}

const PAYOUT_STATUS_SENT = new Set(['completed', 'success']);

/** Retiro ya enviado / acreditado en blockchain (aunque Firestore tarde en sync). */
export function isWithdrawalSettled(
  entry: Pick<Withdrawal, 'status' | 'completedAt' | 'payoutTxHash' | 'payoutStatus'>
): boolean {
  if (entry.completedAt) return true;
  if (entry.status === 'completed') return true;
  if (entry.payoutTxHash?.trim()) return true;
  const payoutStatus = entry.payoutStatus?.trim().toLowerCase();
  if (payoutStatus && PAYOUT_STATUS_SENT.has(payoutStatus)) return true;
  return false;
}

/** Retiro aún no terminal (pendiente de sync o envío). */
export function isWithdrawalActive(
  entry: Pick<Withdrawal, 'status' | 'completedAt' | 'payoutTxHash' | 'payoutStatus'>
): boolean {
  if (isWithdrawalSettled(entry)) return false;
  if (entry.status === 'failed') return false;
  return entry.status === 'pending' || entry.status === 'processing';
}
