/** 1 USD = 1 MCM */
export const MCM_PER_USD = 1;

export const MIN_DEPOSIT_USD = 4;
export const MAX_DEPOSIT_USD = 5000;

/** Fallback if PayKassa min unavailable */
export const PROVIDER_MIN_DEPOSIT_FALLBACK_USD = 4;

export function effectiveDepositMinUsd(providerMinUsd: number): number {
  const rounded = Math.ceil(providerMinUsd * 100) / 100;
  return Math.max(MIN_DEPOSIT_USD, rounded);
}

export const DEPOSIT_EXPIRY_MS = 60 * 60 * 1000;

/** Un solo depósito pendiente por usuario */
export const MAX_ACTIVE_CRYPTO_DEPOSITS = 1;

export type CryptoDepositAsset = 'BTC' | 'USDT_BSC';

export interface CryptoPayCurrencyConfig {
  /** PayKassa system ID */
  systemId: number;
  /** PayKassa currency code */
  currency: string;
  label: string;
  network: string;
}

export const CRYPTO_PAY_CURRENCIES: Record<CryptoDepositAsset, CryptoPayCurrencyConfig> = {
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
export const CREDIT_PAYMENT_STATUSES = new Set(['yes']);

/** Estados terminales sin crédito */
export const FAILED_PAYMENT_STATUSES = new Set([
  'error',
  'cancelled',
  'expired',
  'cancelled duplicate',
]);

/** Estados en los que no se puede regenerar (pago en curso o completado) */
export const NON_CANCELLABLE_PAYMENT_STATUSES = new Set([
  'pending',
  'pending internal',
  'completed',
  'mismatch',
]);
