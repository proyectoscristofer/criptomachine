"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.decodeBase32Secret = decodeBase32Secret;
exports.generateTotpCodeFromBase32 = generateTotpCodeFromBase32;
exports.canGenerateTotpFromBase32 = canGenerateTotpFromBase32;
const crypto = __importStar(require("crypto"));
const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
/** Decodifica secreto Base32 (Google Authenticator / NOWPayments payouts). */
function decodeBase32Secret(input) {
    const str = input.replace(/\s/g, '').toUpperCase().replace(/=+$/, '');
    if (!str || !/^[A-Z2-7]+$/.test(str))
        return null;
    let bits = 0;
    let value = 0;
    const out = [];
    for (const char of str) {
        const idx = BASE32_ALPHABET.indexOf(char);
        if (idx < 0)
            return null;
        value = (value << 5) | idx;
        bits += 5;
        if (bits >= 8) {
            out.push((value >>> (bits - 8)) & 0xff);
            bits -= 8;
        }
    }
    return out.length ? Buffer.from(out) : null;
}
/** TOTP RFC 6238 (SHA-1, 30 s) — compatible con secretos cortos de autenticador (80 bit). */
function generateTotpCodeFromBase32(secretBase32, stepSec = 30, digits = 6) {
    const key = decodeBase32Secret(secretBase32);
    if (!key || key.length < 8)
        return null;
    const counter = Math.floor(Date.now() / 1000 / stepSec);
    const buf = Buffer.alloc(8);
    buf.writeBigUInt64BE(BigInt(counter));
    const hmac = crypto.createHmac('sha1', key).update(buf).digest();
    const offset = hmac[hmac.length - 1] & 0x0f;
    const binary = ((hmac[offset] & 0x7f) << 24) |
        ((hmac[offset + 1] & 0xff) << 16) |
        ((hmac[offset + 2] & 0xff) << 8) |
        (hmac[offset + 3] & 0xff);
    return String(binary % 10 ** digits).padStart(digits, '0');
}
function canGenerateTotpFromBase32(secretBase32) {
    return generateTotpCodeFromBase32(secretBase32) !== null;
}
//# sourceMappingURL=payoutTotp.js.map