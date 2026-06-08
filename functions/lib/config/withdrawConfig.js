"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WITHDRAW_PROCESSING_MS = exports.WITHDRAW_FEE_RATE = exports.MAX_WITHDRAW_MCM = exports.MIN_WITHDRAW_MCM = void 0;
exports.calcWithdrawFee = calcWithdrawFee;
exports.calcWithdrawNet = calcWithdrawNet;
/** 1 MCM = 1 USD */
exports.MIN_WITHDRAW_MCM = 20;
exports.MAX_WITHDRAW_MCM = 50000;
exports.WITHDRAW_FEE_RATE = 0.1;
/** Tiempo hasta marcar el retiro como procesado */
exports.WITHDRAW_PROCESSING_MS = 2 * 60 * 60 * 1000;
function calcWithdrawFee(amountMcm) {
    return Math.round(amountMcm * exports.WITHDRAW_FEE_RATE * 100) / 100;
}
function calcWithdrawNet(amountMcm) {
    return Math.round((amountMcm - calcWithdrawFee(amountMcm)) * 100) / 100;
}
//# sourceMappingURL=withdrawConfig.js.map