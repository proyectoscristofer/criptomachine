import type { WithdrawalNetworkId } from './withdrawalPayout';

/** Moneda NOWPayments por red de retiro del jugador */
export const WITHDRAWAL_NETWORK_CURRENCY: Record<WithdrawalNetworkId, string> = {
  TRC20: 'usdttrc20',
  BEP20: 'usdtbsc',
  BTC: 'btc',
  TRX: 'trx',
};

/** Estados NOWPayments que marcan el retiro como enviado */
export const PAYOUT_FINISHED_STATUSES = new Set(['FINISHED', 'finished']);

/** Estados terminales fallidos — reembolso al jugador */
export const PAYOUT_FAILED_STATUSES = new Set([
  'FAILED',
  'REJECTED',
  'REJECTED_NOT_CHECKED',
  'failed',
  'rejected',
  'rejected_not_checked',
]);
