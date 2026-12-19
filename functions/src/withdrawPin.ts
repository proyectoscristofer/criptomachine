import { scryptSync, randomBytes, timingSafeEqual } from 'node:crypto';

export const WITHDRAW_PIN_LENGTH = 6;

const SCRYPT_OPTIONS = {
  N: 16384,
  r: 8,
  p: 1,
  maxmem: 64 * 1024 * 1024,
} as const;

export function normalizeWithdrawPin(raw: unknown): string | null {
  const pin = String(raw ?? '').trim();
  if (!/^\d{6}$/.test(pin)) return null;
  return pin;
}

export function hashWithdrawPin(pin: string): string {
  const salt = randomBytes(16);
  const hash = scryptSync(pin, salt, 64, SCRYPT_OPTIONS);
  return `${salt.toString('hex')}:${hash.toString('hex')}`;
}

export function verifyWithdrawPin(pin: string, stored: string | undefined): boolean {
  if (!stored?.includes(':')) return false;
  const [saltHex, hashHex] = stored.split(':');
  if (!saltHex || !hashHex) return false;
  try {
    const salt = Buffer.from(saltHex, 'hex');
    const expected = Buffer.from(hashHex, 'hex');
    const actual = scryptSync(pin, salt, expected.length, SCRYPT_OPTIONS);
    return timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}
