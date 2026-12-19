export type WithdrawalNetworkId = 'BEP20' | 'BTC';

export const WITHDRAWAL_NETWORK_IDS: WithdrawalNetworkId[] = ['BEP20', 'BTC'];

const ADDRESS_RULES: Record<WithdrawalNetworkId, RegExp> = {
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
