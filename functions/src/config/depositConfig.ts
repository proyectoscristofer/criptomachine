/** 1 USD = 1 MCM */
export const MCM_PER_USD = 1;

export const MIN_DEPOSIT_USD = 3;
export const MAX_DEPOSIT_USD = 5000;

/** Fallback if NOWPayments min-amount API is unavailable */
export const PROVIDER_MIN_DEPOSIT_FALLBACK_USD = 10;

export function effectiveDepositMinUsd(providerMinUsd: number): number {
  const rounded = Math.ceil(providerMinUsd * 100) / 100;
  return Math.max(MIN_DEPOSIT_USD, rounded);
}

export const DEPOSIT_EXPIRY_MS = 60 * 60 * 1000;

/** Un solo depósito pendiente por usuario */
export const MAX_ACTIVE_CRYPTO_DEPOSITS = 1;

export type CryptoDepositAsset = 'TRX' | 'BTC' | 'USDT_TRC20' | 'USDT_BSC';

export interface CryptoPayCurrencyConfig {
  payCurrency: string;
  network: string;
  label: string;
  /** Tasa de mercado = mínimo más bajo en NOWPayments */
  isFixedRate: boolean;
  isFeePaidByUser: boolean;
}

export const CRYPTO_PAY_CURRENCIES: Record<CryptoDepositAsset, CryptoPayCurrencyConfig> = {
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
export const CREDIT_PAYMENT_STATUSES = new Set(['finished']);

/** Estados terminales sin crédito */
export const FAILED_PAYMENT_STATUSES = new Set([
  'failed',
  'refunded',
  'expired',
]);
