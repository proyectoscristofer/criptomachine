"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PAYOUT_FAILED_STATUSES = exports.PAYOUT_FINISHED_STATUSES = exports.WITHDRAWAL_NETWORK_CURRENCY = exports.WITHDRAWAL_NETWORK_PAYOUT = void 0;
exports.isPaykassaWithdrawalFinished = isPaykassaWithdrawalFinished;
/** Red de retiro → PayKassa system ID */
exports.WITHDRAWAL_NETWORK_PAYOUT = {
    BEP20: 31,
    BTC: 11,
};
/** Red de retiro → PayKassa currency */
exports.WITHDRAWAL_NETWORK_CURRENCY = {
    BEP20: 'USDT',
    BTC: 'BTC',
};
/** Estados PayKassa que marcan el retiro como enviado */
exports.PAYOUT_FINISHED_STATUSES = new Set(['completed', 'COMPLETED']);
/** Estados terminales fallidos — reembolso al jugador */
exports.PAYOUT_FAILED_STATUSES = new Set(['error', 'ERROR', 'failed', 'FAILED']);
function hasPaykassaOnChainProof(op) {
    if (op.tx_url?.trim())
        return true;
    if (op.finished_at_utc)
        return true;
    if (Array.isArray(op.tx) && op.tx.some((row) => row.txid?.trim() || row.tx_url?.trim() || row.url?.trim())) {
        return true;
    }
    if (typeof op.tx_id === 'string' && op.tx_id.trim())
        return true;
    if (Array.isArray(op.tx_id) && op.tx_id.some((v) => typeof v === 'string' && v.trim()))
        return true;
    return false;
}
/** Cash-out aceptado o con prueba on-chain cuenta como enviado. */
function isPaykassaWithdrawalFinished(op) {
    const status = op.status.trim();
    const lower = status.toLowerCase();
    if (exports.PAYOUT_FINISHED_STATUSES.has(status) || exports.PAYOUT_FINISHED_STATUSES.has(lower)) {
        return true;
    }
    if (exports.PAYOUT_FAILED_STATUSES.has(status) || exports.PAYOUT_FAILED_STATUSES.has(lower)) {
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
//# sourceMappingURL=withdrawPayoutConfig.js.map