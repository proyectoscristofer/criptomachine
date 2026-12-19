/** 1 MCM = 1 USD */
export declare const MIN_WITHDRAW_MCM = 15;
export declare const MAX_WITHDRAW_MCM = 50000;
export declare const WITHDRAW_FEE_RATE = 0.1;
/** Tiempo hasta ejecutar el payout en PayKassa (0 = inmediato) */
export declare const WITHDRAW_PROCESSING_MS = 0;
/** Reintento de payout cuando el pool PayKassa no tiene liquidez suficiente */
export declare const WITHDRAW_PAYOUT_RETRY_MS: number;
/** Cuentas nuevas: retiros bloqueados durante 3 días desde el registro */
export declare const WITHDRAW_NEW_ACCOUNT_LOCK_DAYS = 3;
export declare const WITHDRAW_NEW_ACCOUNT_LOCK_MS: number;
/** Máximo de retiros por ventana móvil (rolling) */
export declare const WITHDRAW_MAX_PER_WINDOW = 3;
export declare const WITHDRAW_WINDOW_DAYS = 7;
export declare const WITHDRAW_WINDOW_MS: number;
/** Tope diario por cuenta (1 MCM = 1 USD). Solo servidor — no exponer al cliente. */
export declare const MAX_DAILY_WITHDRAW_MCM = 800;
export declare const WITHDRAW_DAILY_WINDOW_MS: number;
/** Mensaje genérico cuando se supera el tope diario (sin revelar el límite). */
export declare const WITHDRAW_DAILY_LIMIT_MESSAGE = "No se pudo procesar el retiro en este momento. Int\u00E9ntalo m\u00E1s tarde.";
export type WithdrawCountableStatus = 'pending' | 'processing' | 'completed';
export declare function countsTowardWithdrawLimit(status: string): status is WithdrawCountableStatus;
export interface WithdrawRateLimitStatus {
    allowed: boolean;
    count: number;
    limit: number;
    windowDays: number;
    /** Cuándo se libera un hueco si el límite está lleno */
    nextAvailableAt: number | null;
}
export declare function getWithdrawRateLimitStatus(withdrawals: Array<{
    requestedAt: number;
    status: string;
}>, now?: number): WithdrawRateLimitStatus;
export interface WithdrawLockStatus {
    allowed: boolean;
    unlockAt: number;
    daysRemaining: number;
}
export declare function getWithdrawLockStatus(createdAt: number | undefined | null, now?: number): WithdrawLockStatus;
export type WithdrawBlockReason = 'withdrawals_blocked' | 'new_account_lock';
export interface WithdrawEligibility {
    allowed: boolean;
    reason?: WithdrawBlockReason;
    lock: WithdrawLockStatus;
    bypassNewAccountLock: boolean;
    withdrawalsBlocked: boolean;
}
export declare function resolveWithdrawEligibility(user: {
    createdAt?: number | null;
    withdrawalsBlocked?: boolean;
    withdrawBypassNewAccountLock?: boolean;
}, now?: number): WithdrawEligibility;
export declare function calcWithdrawFee(amountMcm: number): number;
export declare function calcWithdrawNet(amountMcm: number): number;
//# sourceMappingURL=withdrawConfig.d.ts.map