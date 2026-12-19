"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WITHDRAW_DAILY_LIMIT_MESSAGE = exports.WITHDRAW_DAILY_WINDOW_MS = exports.MAX_DAILY_WITHDRAW_MCM = exports.WITHDRAW_WINDOW_MS = exports.WITHDRAW_WINDOW_DAYS = exports.WITHDRAW_MAX_PER_WINDOW = exports.WITHDRAW_NEW_ACCOUNT_LOCK_MS = exports.WITHDRAW_NEW_ACCOUNT_LOCK_DAYS = exports.WITHDRAW_PAYOUT_RETRY_MS = exports.WITHDRAW_PROCESSING_MS = exports.WITHDRAW_FEE_RATE = exports.MAX_WITHDRAW_MCM = exports.MIN_WITHDRAW_MCM = void 0;
exports.countsTowardWithdrawLimit = countsTowardWithdrawLimit;
exports.getWithdrawRateLimitStatus = getWithdrawRateLimitStatus;
exports.getWithdrawLockStatus = getWithdrawLockStatus;
exports.resolveWithdrawEligibility = resolveWithdrawEligibility;
exports.calcWithdrawFee = calcWithdrawFee;
exports.calcWithdrawNet = calcWithdrawNet;
/** 1 MCM = 1 USD */
exports.MIN_WITHDRAW_MCM = 15;
exports.MAX_WITHDRAW_MCM = 50000;
exports.WITHDRAW_FEE_RATE = 0.1;
/** Tiempo hasta ejecutar el payout en PayKassa (0 = inmediato) */
exports.WITHDRAW_PROCESSING_MS = 0;
/** Reintento de payout cuando el pool PayKassa no tiene liquidez suficiente */
exports.WITHDRAW_PAYOUT_RETRY_MS = 20 * 60 * 1000;
/** Cuentas nuevas: retiros bloqueados durante 3 días desde el registro */
exports.WITHDRAW_NEW_ACCOUNT_LOCK_DAYS = 3;
exports.WITHDRAW_NEW_ACCOUNT_LOCK_MS = exports.WITHDRAW_NEW_ACCOUNT_LOCK_DAYS * 24 * 60 * 60 * 1000;
/** Máximo de retiros por ventana móvil (rolling) */
exports.WITHDRAW_MAX_PER_WINDOW = 3;
exports.WITHDRAW_WINDOW_DAYS = 7;
exports.WITHDRAW_WINDOW_MS = exports.WITHDRAW_WINDOW_DAYS * 24 * 60 * 60 * 1000;
/** Tope diario por cuenta (1 MCM = 1 USD). Solo servidor — no exponer al cliente. */
exports.MAX_DAILY_WITHDRAW_MCM = 800;
exports.WITHDRAW_DAILY_WINDOW_MS = 24 * 60 * 60 * 1000;
/** Mensaje genérico cuando se supera el tope diario (sin revelar el límite). */
exports.WITHDRAW_DAILY_LIMIT_MESSAGE = 'No se pudo procesar el retiro en este momento. Inténtalo más tarde.';
function countsTowardWithdrawLimit(status) {
    return status === 'pending' || status === 'processing' || status === 'completed';
}
function getWithdrawRateLimitStatus(withdrawals, now = Date.now()) {
    const windowStart = now - exports.WITHDRAW_WINDOW_MS;
    const inWindow = withdrawals.filter((entry) => entry.requestedAt >= windowStart && countsTowardWithdrawLimit(entry.status));
    const count = inWindow.length;
    const allowed = count < exports.WITHDRAW_MAX_PER_WINDOW;
    let nextAvailableAt = null;
    if (inWindow.length > 0) {
        const oldest = Math.min(...inWindow.map((entry) => entry.requestedAt));
        nextAvailableAt = oldest + exports.WITHDRAW_WINDOW_MS;
    }
    return {
        allowed,
        count,
        limit: exports.WITHDRAW_MAX_PER_WINDOW,
        windowDays: exports.WITHDRAW_WINDOW_DAYS,
        nextAvailableAt: allowed ? null : nextAvailableAt,
    };
}
function getWithdrawLockStatus(createdAt, now = Date.now()) {
    if (!createdAt || !Number.isFinite(createdAt)) {
        return { allowed: true, unlockAt: now, daysRemaining: 0 };
    }
    const unlockAt = createdAt + exports.WITHDRAW_NEW_ACCOUNT_LOCK_MS;
    if (now >= unlockAt) {
        return { allowed: true, unlockAt, daysRemaining: 0 };
    }
    const daysRemaining = Math.ceil((unlockAt - now) / (24 * 60 * 60 * 1000));
    return { allowed: false, unlockAt, daysRemaining };
}
function resolveWithdrawEligibility(user, now = Date.now()) {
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
function calcWithdrawFee(amountMcm) {
    return Math.round(amountMcm * exports.WITHDRAW_FEE_RATE * 100) / 100;
}
function calcWithdrawNet(amountMcm) {
    return Math.round((amountMcm - calcWithdrawFee(amountMcm)) * 100) / 100;
}
//# sourceMappingURL=withdrawConfig.js.map