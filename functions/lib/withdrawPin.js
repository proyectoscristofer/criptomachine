"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WITHDRAW_PIN_LENGTH = void 0;
exports.normalizeWithdrawPin = normalizeWithdrawPin;
exports.hashWithdrawPin = hashWithdrawPin;
exports.verifyWithdrawPin = verifyWithdrawPin;
const node_crypto_1 = require("node:crypto");
exports.WITHDRAW_PIN_LENGTH = 6;
const SCRYPT_OPTIONS = {
    N: 16384,
    r: 8,
    p: 1,
    maxmem: 64 * 1024 * 1024,
};
function normalizeWithdrawPin(raw) {
    const pin = String(raw ?? '').trim();
    if (!/^\d{6}$/.test(pin))
        return null;
    return pin;
}
function hashWithdrawPin(pin) {
    const salt = (0, node_crypto_1.randomBytes)(16);
    const hash = (0, node_crypto_1.scryptSync)(pin, salt, 64, SCRYPT_OPTIONS);
    return `${salt.toString('hex')}:${hash.toString('hex')}`;
}
function verifyWithdrawPin(pin, stored) {
    if (!stored?.includes(':'))
        return false;
    const [saltHex, hashHex] = stored.split(':');
    if (!saltHex || !hashHex)
        return false;
    try {
        const salt = Buffer.from(saltHex, 'hex');
        const expected = Buffer.from(hashHex, 'hex');
        const actual = (0, node_crypto_1.scryptSync)(pin, salt, expected.length, SCRYPT_OPTIONS);
        return (0, node_crypto_1.timingSafeEqual)(actual, expected);
    }
    catch {
        return false;
    }
}
//# sourceMappingURL=withdrawPin.js.map