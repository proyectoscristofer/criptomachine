"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FAILED_PAYMENT_STATUSES = exports.CREDIT_PAYMENT_STATUSES = exports.CRYPTO_PAY_CURRENCIES = exports.MAX_ACTIVE_CRYPTO_DEPOSITS = exports.DEPOSIT_EXPIRY_MS = exports.PROVIDER_MIN_DEPOSIT_FALLBACK_USD = exports.MAX_DEPOSIT_USD = exports.MIN_DEPOSIT_USD = exports.MCM_PER_USD = void 0;
exports.effectiveDepositMinUsd = effectiveDepositMinUsd;
/** 1 USD = 1 MCM */
exports.MCM_PER_USD = 1;
exports.MIN_DEPOSIT_USD = 3;
exports.MAX_DEPOSIT_USD = 5000;
/** Fallback if NOWPayments min-amount API is unavailable */
exports.PROVIDER_MIN_DEPOSIT_FALLBACK_USD = 10;
function effectiveDepositMinUsd(providerMinUsd) {
    const rounded = Math.ceil(providerMinUsd * 100) / 100;
    return Math.max(exports.MIN_DEPOSIT_USD, rounded);
}
exports.DEPOSIT_EXPIRY_MS = 60 * 60 * 1000;
/** Un solo depósito pendiente por usuario */
exports.MAX_ACTIVE_CRYPTO_DEPOSITS = 1;
exports.CRYPTO_PAY_CURRENCIES = {
    TRX: {
        payCurrency: 'trx',
        network: 'TRC20',
        label: 'TRX (Tron)',
        isFixedRate: false,
        isFeePaidByUser: false,
    },
    USDT_TRC20: {
        payCurrency: 'usdttrc20',
        network: 'TRC20',
        label: 'USDT (TRC20)',
        isFixedRate: false,
        isFeePaidByUser: false,
    },
    USDT_BSC: {
        payCurrency: 'usdtbsc',
        network: 'BSC (BEP20)',
        label: 'USDT (BSC)',
        isFixedRate: true,
        isFeePaidByUser: true,
    },
    BTC: {
        payCurrency: 'btc',
        network: 'BTC',
        label: 'Bitcoin (BTC)',
        isFixedRate: true,
        isFeePaidByUser: true,
    },
};
/** Estados NOWPayments que acreditan MCM */
exports.CREDIT_PAYMENT_STATUSES = new Set(['finished']);
/** Estados terminales sin crédito */
exports.FAILED_PAYMENT_STATUSES = new Set([
    'failed',
    'refunded',
    'expired',
]);
//# sourceMappingURL=depositConfig.js.map