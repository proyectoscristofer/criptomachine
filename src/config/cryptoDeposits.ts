import i18n from '../i18n';

export const MIN_DEPOSIT_USD = 4;
export const MAX_DEPOSIT_USD = 5000;
export const MAX_ACTIVE_CRYPTO_DEPOSITS = 1;

export const CRYPTO_DEPOSIT_ASSETS = [
  {
    id: 'USDT_BSC' as const,
    label: 'USDT',
    network: 'BSC · BEP20',
  },
  {
    id: 'BTC' as const,
    label: 'Bitcoin',
    network: 'BTC',
  },
];

const ASSET_HINT_KEYS: Record<string, string> = {
  USDT_BSC: 'deposit.crypto.assets.usdtBsc.hint',
  BTC: 'deposit.crypto.assets.btc.hint',
};

export function getAssetHint(assetId: string): string {
  const key = ASSET_HINT_KEYS[assetId];
  return key ? i18n.t(key) : '';
}

export function getDepositStatusLabel(status: string): string {
  const key = `deposit.crypto.status.${status}`;
  const translated = i18n.t(key);
  return translated !== key ? translated : status;
}

export function depositAssetLabel(asset: string): string {
  const found = CRYPTO_DEPOSIT_ASSETS.find((a) => a.id === asset);
  if (found) return `${found.label} · ${found.network}`;
  if (asset === 'USDT' || asset === 'USDT_TRC20' || asset === 'TRX') {
    return 'USDT · BSC · BEP20';
  }
  return asset;
}

const INACTIVE_DEPOSIT_STATUSES = new Set([
  'failed',
  'error',
  'refunded',
  'expired',
  'cancelled',
  'cancelled duplicate',
  'completed',
  'mismatch',
]);

export function isDepositActive(status: string, credited: boolean, expiresAt: number): boolean {
  if (credited) return false;
  if (INACTIVE_DEPOSIT_STATUSES.has(status)) return false;
  return expiresAt > Date.now();
}

const CONFIRMING_DEPOSIT_STATUSES = new Set([
  'pending',
  'pending internal',
  'confirming',
  'confirmed',
  'sending',
  'partially_paid',
]);

export function isDepositConfirming(status: string, credited: boolean): boolean {
  if (credited) return false;
  return CONFIRMING_DEPOSIT_STATUSES.has(status);
}

export function isDepositAwaitingPayment(status: string, credited: boolean): boolean {
  if (credited) return false;
  return !isDepositConfirming(status, credited);
}
