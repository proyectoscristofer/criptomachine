/** 1 USD = 1 MCM */
export declare const MCM_PER_USD = 1;
export declare const MIN_DEPOSIT_USD = 3;
export declare const MAX_DEPOSIT_USD = 5000;
/** Fallback if NOWPayments min-amount API is unavailable */
export declare const PROVIDER_MIN_DEPOSIT_FALLBACK_USD = 10;
export declare function effectiveDepositMinUsd(providerMinUsd: number): number;
export declare const DEPOSIT_EXPIRY_MS: number;
/** Un solo depósito pendiente por usuario */
export declare const MAX_ACTIVE_CRYPTO_DEPOSITS = 1;
export type CryptoDepositAsset = 'TRX' | 'BTC' | 'USDT_TRC20' | 'USDT_BSC';
export interface CryptoPayCurrencyConfig {
    payCurrency: string;
    network: string;
    label: string;
    /** Tasa de mercado = mínimo más bajo en NOWPayments */
    isFixedRate: boolean;
    isFeePaidByUser: boolean;
}
export declare const CRYPTO_PAY_CURRENCIES: Record<CryptoDepositAsset, CryptoPayCurrencyConfig>;
/** Estados NOWPayments que acreditan MCM */
export declare const CREDIT_PAYMENT_STATUSES: Set<string>;
/** Estados terminales sin crédito */
export declare const FAILED_PAYMENT_STATUSES: Set<string>;
//# sourceMappingURL=depositConfig.d.ts.map