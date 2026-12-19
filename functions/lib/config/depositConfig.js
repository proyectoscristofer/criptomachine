"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.NON_CANCELLABLE_PAYMENT_STATUSES = exports.FAILED_PAYMENT_STATUSES = exports.CREDIT_PAYMENT_STATUSES = exports.CRYPTO_PAY_CURRENCIES = exports.MAX_ACTIVE_CRYPTO_DEPOSITS = exports.DEPOSIT_EXPIRY_MS = exports.PROVIDER_MIN_DEPOSIT_FALLBACK_USD = exports.MAX_DEPOSIT_USD = exports.MIN_DEPOSIT_USD = exports.MCM_PER_USD = void 0;
exports.effectiveDepositMinUsd = effectiveDepositMinUsd;
/** 1 USD = 1 MCM */
exports.MCM_PER_USD = 1;
exports.MIN_DEPOSIT_USD = 4;
exports.MAX_DEPOSIT_USD = 5000;
/** Fallback if PayKassa min unavailable */
exports.PROVIDER_MIN_DEPOSIT_FALLBACK_USD = 4;
function effectiveDepositMinUsd(providerMinUsd) {
    const rounded = Math.ceil(providerMinUsd * 100) / 100;
    return Math.max(exports.MIN_DEPOSIT_USD, rounded);
}
exports.DEPOSIT_EXPIRY_MS = 60 * 60 * 1000;
/** Un solo depósito pendiente por usuario */
exports.MAX_ACTIVE_CRYPTO_DEPOSITS = 1;
exports.CRYPTO_PAY_CURRENCIES = {
    USDT_BSC: {
        systemId: 31,
        currency: 'USDT',
        network: 'BSC',
        label: 'USDT (BSC)',
    },
    BTC: {
        systemId: 11,
        currency: 'BTC',
        network: 'BTC',
        label: 'Bitcoin (BTC)',
    },
};
/** Estados PayKassa que acreditan MCM (status 'yes' = credited) */
exports.CREDIT_PAYMENT_STATUSES = new Set(['yes']);
/** Estados terminales sin crédito */
exports.FAILED_PAYMENT_STATUSES = new Set([
    'error',
    'cancelled',
    'expired',
    'cancelled duplicate',
]);
/** Estados en los que no se puede regenerar (pago en curso o completado) */
exports.NON_CANCELLABLE_PAYMENT_STATUSES = new Set([
    'pending',
    'pending internal',
    'completed',
    'mismatch',
]);
//# sourceMappingURL=depositConfig.js.map