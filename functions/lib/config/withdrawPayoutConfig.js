"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PAYOUT_FAILED_STATUSES = exports.PAYOUT_FINISHED_STATUSES = exports.WITHDRAWAL_NETWORK_CURRENCY = void 0;
/** Moneda NOWPayments por red de retiro del jugador */
exports.WITHDRAWAL_NETWORK_CURRENCY = {
    TRC20: 'usdttrc20',
    BEP20: 'usdtbsc',
    BTC: 'btc',
    TRX: 'trx',
};
/** Estados NOWPayments que marcan el retiro como enviado */
exports.PAYOUT_FINISHED_STATUSES = new Set(['FINISHED', 'finished']);
/** Estados terminales fallidos — reembolso al jugador */
exports.PAYOUT_FAILED_STATUSES = new Set([
    'FAILED',
    'REJECTED',
    'REJECTED_NOT_CHECKED',
    'failed',
    'rejected',
    'rejected_not_checked',
]);
//# sourceMappingURL=withdrawPayoutConfig.js.map