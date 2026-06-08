"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WITHDRAWAL_NETWORK_IDS = void 0;
exports.isWithdrawalNetworkId = isWithdrawalNetworkId;
exports.validateWithdrawalAddress = validateWithdrawalAddress;
exports.WITHDRAWAL_NETWORK_IDS = ['TRC20', 'BEP20', 'BTC', 'TRX'];
const ADDRESS_RULES = {
    TRC20: /^T[1-9A-HJ-NP-Za-km-z]{33}$/,
    TRX: /^T[1-9A-HJ-NP-Za-km-z]{33}$/,
    BEP20: /^0x[a-fA-F0-9]{40}$/,
    BTC: /^(bc1|[13])[a-zA-HJ-NP-Z0-9]{25,62}$/,
};
function isWithdrawalNetworkId(value) {
    return exports.WITHDRAWAL_NETWORK_IDS.includes(value);
}
function validateWithdrawalAddress(network, address) {
    const trimmed = address.trim();
    if (!trimmed || trimmed.length > 128)
        return false;
    return ADDRESS_RULES[network].test(trimmed);
}
//# sourceMappingURL=withdrawalPayout.js.map