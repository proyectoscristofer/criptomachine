export type WithdrawalNetworkId = 'TRC20' | 'BEP20' | 'BTC' | 'TRX';

export const WITHDRAWAL_NETWORK_IDS: WithdrawalNetworkId[] = ['TRC20', 'BEP20', 'BTC', 'TRX'];

const ADDRESS_RULES: Record<WithdrawalNetworkId, RegExp> = {
  TRC20: /^T[1-9A-HJ-NP-Za-km-z]{33}$/,
  TRX: /^T[1-9A-HJ-NP-Za-km-z]{33}$/,
  BEP20: /^0x[a-fA-F0-9]{40}$/,
  BTC: /^(bc1|[13])[a-zA-HJ-NP-Z0-9]{25,62}$/,
};

export function isWithdrawalNetworkId(value: string): value is WithdrawalNetworkId {
  return (WITHDRAWAL_NETWORK_IDS as string[]).includes(value);
}

export function validateWithdrawalAddress(
  network: WithdrawalNetworkId,
  address: string
): boolean {
  const trimmed = address.trim();
  if (!trimmed || trimmed.length > 128) return false;
  return ADDRESS_RULES[network].test(trimmed);
}
