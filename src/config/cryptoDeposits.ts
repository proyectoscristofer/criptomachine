import i18n from '../i18n';

export const MIN_DEPOSIT_USD = 3;
export const MAX_DEPOSIT_USD = 5000;
export const MAX_ACTIVE_CRYPTO_DEPOSITS = 1;

export const CRYPTO_DEPOSIT_ASSETS = [
  {
    id: 'TRX' as const,
    label: 'TRX',
    network: 'Tron · TRC20',
  },
  {
    id: 'USDT_TRC20' as const,
    label: 'USDT',
    network: 'TRC20 · Tron',
  },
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
  TRX: 'deposit.crypto.assets.trx.hint',
  USDT_BSC: 'deposit.crypto.assets.usdtBsc.hint',
  USDT_TRC20: 'deposit.crypto.assets.usdtTrc20.hint',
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
  if (asset === 'USDT') return 'USDT · TRC20';
  return asset;
}

export function isDepositActive(status: string, credited: boolean, expiresAt: number): boolean {
  if (credited) return false;
  if (['failed', 'refunded', 'expired'].includes(status)) return false;
  return expiresAt > Date.now();
}
