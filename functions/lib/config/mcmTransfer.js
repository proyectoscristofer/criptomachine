"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MCM_TRANSFER_MAX_AMOUNT = exports.MCM_TRANSFER_MIN_AMOUNT = exports.MCM_TRANSFER_MIN_ACCOUNT_AGE_MS = exports.MCM_TRANSFER_MIN_ACCOUNT_AGE_DAYS = void 0;
exports.roundMcm = roundMcm;
exports.getMcmTransferUnlockAt = getMcmTransferUnlockAt;
exports.getMcmTransferEligibility = getMcmTransferEligibility;
/** Antigüedad mínima de cuenta para enviar MCM a otros jugadores (3 meses ≈ 90 días). */
exports.MCM_TRANSFER_MIN_ACCOUNT_AGE_DAYS = 90;
exports.MCM_TRANSFER_MIN_ACCOUNT_AGE_MS = exports.MCM_TRANSFER_MIN_ACCOUNT_AGE_DAYS * 24 * 60 * 60 * 1000;
exports.MCM_TRANSFER_MIN_AMOUNT = 1;
exports.MCM_TRANSFER_MAX_AMOUNT = 100000;
function roundMcm(value) {
    return Math.round(value * 100) / 100;
}
function getMcmTransferUnlockAt(createdAt) {
    if (!createdAt || !Number.isFinite(createdAt))
        return null;
    return createdAt + exports.MCM_TRANSFER_MIN_ACCOUNT_AGE_MS;
}
function getMcmTransferEligibility(createdAt, options, now = Date.now()) {
    if (options?.bypassAgeLock === true) {
        return { allowed: true, unlockAt: getMcmTransferUnlockAt(createdAt), daysRemaining: 0 };
    }
    const unlockAt = getMcmTransferUnlockAt(createdAt);
    if (!unlockAt) {
        return { allowed: false, unlockAt: null, daysRemaining: exports.MCM_TRANSFER_MIN_ACCOUNT_AGE_DAYS };
    }
    if (now >= unlockAt) {
        return { allowed: true, unlockAt, daysRemaining: 0 };
    }
    const daysRemaining = Math.max(1, Math.ceil((unlockAt - now) / (24 * 60 * 60 * 1000)));
    return { allowed: false, unlockAt, daysRemaining };
}
//# sourceMappingURL=mcmTransfer.js.map