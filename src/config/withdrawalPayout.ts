import type { CryptoDepositAsset } from '../types';

export type WithdrawalNetworkId = 'BEP20' | 'BTC';

export const WITHDRAWAL_NETWORKS: {
  id: WithdrawalNetworkId;
  labelKey: string;
  subtitleKey: string;
  assetId: CryptoDepositAsset;
}[] = [
  {
    id: 'BEP20',
    labelKey: 'bank.networks.usdtBep20',
    subtitleKey: 'bank.networks.bep20Subtitle',
    assetId: 'USDT_BSC',
  },
  {
    id: 'BTC',
    labelKey: 'bank.networks.btc',
    subtitleKey: 'bank.networks.btcSubtitle',
    assetId: 'BTC',
  },
];

export const ALLOWED_WALLETS: {
  id: string;
  labelKey: string;
  networks: WithdrawalNetworkId[];
}[] = [
  { id: 'trust', labelKey: 'bank.wallets.trust', networks: ['BEP20', 'BTC'] },
  { id: 'metamask', labelKey: 'bank.wallets.metamask', networks: ['BEP20'] },
  { id: 'binance', labelKey: 'bank.wallets.binance', networks: ['BEP20'] },
];

const ADDRESS_RULES: Record<WithdrawalNetworkId, RegExp> = {
  BEP20: /^0x[a-fA-F0-9]{40}$/,
  BTC: /^(bc1|[13])[a-zA-HJ-NP-Z0-9]{25,62}$/,
};

const LEGACY_WITHDRAWAL_NETWORKS = new Set(['TRC20', 'TRX']);

export function isWithdrawalNetworkId(value: string): value is WithdrawalNetworkId {
  return WITHDRAWAL_NETWORKS.some((n) => n.id === value);
}

export function normalizeWithdrawalNetwork(value: string | undefined | null): WithdrawalNetworkId {
  if (value && isWithdrawalNetworkId(value)) return value;
  return 'BEP20';
}

export function isLegacyWithdrawalNetwork(value: string | undefined | null): boolean {
  return Boolean(value && LEGACY_WITHDRAWAL_NETWORKS.has(value));
}

export function validateWithdrawalAddress(
  network: WithdrawalNetworkId,
  address: string
): boolean {
  const trimmed = address.trim();
  if (!trimmed || trimmed.length > 128) return false;
  return ADDRESS_RULES[network].test(trimmed);
}
