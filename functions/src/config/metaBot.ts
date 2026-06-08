export const META_BOT_DAILY_FEE_RATE = 0.05;

export const META_BOT_PERMANENT_EXPIRY = 9_999_999_999_999;

export const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export function calcMetaBotDailyFee(totalProduction: number): number {
  return Math.round(totalProduction * META_BOT_DAILY_FEE_RATE * 100) / 100;
}

export function isMetaBotActive(expiresAt: number | undefined | null, now = Date.now()): boolean {
  return expiresAt != null && expiresAt > now;
}

export function isMetaBotEnabled(enabled: boolean | undefined | null): boolean {
  return enabled !== false;
}
