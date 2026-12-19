import type { WithdrawalNetworkId } from './withdrawalPayout';

/** Red de retiro → PayKassa system ID */
export const WITHDRAWAL_NETWORK_PAYOUT: Record<WithdrawalNetworkId, number> = {
  BEP20: 31,
  BTC: 11,
};

/** Red de retiro → PayKassa currency */
export const WITHDRAWAL_NETWORK_CURRENCY: Record<WithdrawalNetworkId, string> = {
  BEP20: 'USDT',
  BTC: 'BTC',
};

/** Estados PayKassa que marcan el retiro como enviado */
export const PAYOUT_FINISHED_STATUSES = new Set(['completed', 'COMPLETED']);

/** Estados terminales fallidos — reembolso al jugador */
export const PAYOUT_FAILED_STATUSES = new Set(['error', 'ERROR', 'failed', 'FAILED']);

export interface PaykassaWithdrawalSnapshot {
  status: string;
  type?: string;
  tx_url?: string;
  tx?: Array<{ txid?: string; tx_url?: string; url?: string }>;
  tx_id?: string | string[];
  finished_at_utc?: number | null;
}

function hasPaykassaOnChainProof(op: PaykassaWithdrawalSnapshot): boolean {
  if (op.tx_url?.trim()) return true;
  if (op.finished_at_utc) return true;
  if (Array.isArray(op.tx) && op.tx.some((row) => row.txid?.trim() || row.tx_url?.trim() || row.url?.trim())) {
    return true;
  }
  if (typeof op.tx_id === 'string' && op.tx_id.trim()) return true;
  if (Array.isArray(op.tx_id) && op.tx_id.some((v) => typeof v === 'string' && v.trim())) return true;
  return false;
}

/** Cash-out aceptado o con prueba on-chain cuenta como enviado. */
export function isPaykassaWithdrawalFinished(op: PaykassaWithdrawalSnapshot): boolean {
  const status = op.status.trim();
  const lower = status.toLowerCase();
  if (PAYOUT_FINISHED_STATUSES.has(status) || PAYOUT_FINISHED_STATUSES.has(lower)) {
    return true;
  }
  if (PAYOUT_FAILED_STATUSES.has(status) || PAYOUT_FAILED_STATUSES.has(lower)) {
    return false;
  }
  if (hasPaykassaOnChainProof(op)) {
    return true;
  }
  const type = (op.type ?? '').toLowerCase();
  if (type === 'cash_out' || type === 'mass_cash_out') {
    return true;
  }
  return false;
}
