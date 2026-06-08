import type { CryptoDepositAsset } from '../types';

export type WithdrawalNetworkId = 'TRC20' | 'BEP20' | 'BTC' | 'TRX';

export const WITHDRAWAL_NETWORKS: {
  id: WithdrawalNetworkId;
  labelKey: string;
  subtitleKey: string;
  assetId: CryptoDepositAsset;
}[] = [
  {
    id: 'TRC20',
    labelKey: 'bank.networks.usdtTrc20',
    subtitleKey: 'bank.networks.trc20Subtitle',
    assetId: 'USDT_TRC20',
  },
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
  {
    id: 'TRX',
    labelKey: 'bank.networks.trx',
    subtitleKey: 'bank.networks.trxSubtitle',
    assetId: 'TRX',
  },
];

export const ALLOWED_WALLETS: {
  id: string;
  labelKey: string;
  networks: WithdrawalNetworkId[];
}[] = [
  { id: 'trust', labelKey: 'bank.wallets.trust', networks: ['TRC20', 'BEP20', 'BTC', 'TRX'] },
  { id: 'metamask', labelKey: 'bank.wallets.metamask', networks: ['BEP20'] },
  { id: 'tronlink', labelKey: 'bank.wallets.tronlink', networks: ['TRC20', 'TRX'] },
  { id: 'binance', labelKey: 'bank.wallets.binance', networks: ['BEP20', 'TRC20'] },
];

const ADDRESS_RULES: Record<WithdrawalNetworkId, RegExp> = {
  TRC20: /^T[1-9A-HJ-NP-Za-km-z]{33}$/,
  TRX: /^T[1-9A-HJ-NP-Za-km-z]{33}$/,
  BEP20: /^0x[a-fA-F0-9]{40}$/,
  BTC: /^(bc1|[13])[a-zA-HJ-NP-Z0-9]{25,62}$/,
};

export function isWithdrawalNetworkId(value: string): value is WithdrawalNetworkId {
  return WITHDRAWAL_NETWORKS.some((n) => n.id === value);
}

export function validateWithdrawalAddress(
  network: WithdrawalNetworkId,
  address: string
): boolean {
  const trimmed = address.trim();
  if (!trimmed || trimmed.length > 128) return false;
  return ADDRESS_RULES[network].test(trimmed);
}
