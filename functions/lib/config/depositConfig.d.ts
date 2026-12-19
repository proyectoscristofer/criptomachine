/** 1 USD = 1 MCM */
export declare const MCM_PER_USD = 1;
export declare const MIN_DEPOSIT_USD = 4;
export declare const MAX_DEPOSIT_USD = 5000;
/** Fallback if PayKassa min unavailable */
export declare const PROVIDER_MIN_DEPOSIT_FALLBACK_USD = 4;
export declare function effectiveDepositMinUsd(providerMinUsd: number): number;
export declare const DEPOSIT_EXPIRY_MS: number;
/** Un solo depósito pendiente por usuario */
export declare const MAX_ACTIVE_CRYPTO_DEPOSITS = 1;
export type CryptoDepositAsset = 'BTC' | 'USDT_BSC';
export interface CryptoPayCurrencyConfig {
    /** PayKassa system ID */
    systemId: number;
    /** PayKassa currency code */
    currency: string;
    label: string;
    network: string;
}
export declare const CRYPTO_PAY_CURRENCIES: Record<CryptoDepositAsset, CryptoPayCurrencyConfig>;
/** Estados PayKassa que acreditan MCM (status 'yes' = credited) */
export declare const CREDIT_PAYMENT_STATUSES: Set<string>;
/** Estados terminales sin crédito */
export declare const FAILED_PAYMENT_STATUSES: Set<string>;
/** Estados en los que no se puede regenerar (pago en curso o completado) */
export declare const NON_CANCELLABLE_PAYMENT_STATUSES: Set<string>;
//# sourceMappingURL=depositConfig.d.ts.map