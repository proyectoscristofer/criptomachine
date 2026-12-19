import * as crypto from 'crypto';

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

/** Decodifica secreto Base32 (Google Authenticator / NOWPayments payouts). */
export function decodeBase32Secret(input: string): Buffer | null {
  const str = input.replace(/\s/g, '').toUpperCase().replace(/=+$/, '');
  if (!str || !/^[A-Z2-7]+$/.test(str)) return null;

  let bits = 0;
  let value = 0;
  const out: number[] = [];

  for (const char of str) {
    const idx = BASE32_ALPHABET.indexOf(char);
    if (idx < 0) return null;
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
export function generateTotpCodeFromBase32(
  secretBase32: string,
  stepSec = 30,
  digits = 6
): string | null {
  const key = decodeBase32Secret(secretBase32);
  if (!key || key.length < 8) return null;

  const counter = Math.floor(Date.now() / 1000 / stepSec);
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64BE(BigInt(counter));

  const hmac = crypto.createHmac('sha1', key).update(buf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);

  return String(binary % 10 ** digits).padStart(digits, '0');
}

export function canGenerateTotpFromBase32(secretBase32: string): boolean {
  return generateTotpCodeFromBase32(secretBase32) !== null;
}
