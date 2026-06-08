/** Daily service fee: 5 % of farm total production (active machines) per bot run */
export const META_BOT_DAILY_FEE_RATE = 0.05;

/** Perpetual activation — stored as metaBotExpiresAt for existing schema */
export const META_BOT_PERMANENT_EXPIRY = 9_999_999_999_999;

export const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export function calcMetaBotDailyFee(totalProduction: number): number {
  return Math.round(totalProduction * META_BOT_DAILY_FEE_RATE * 100) / 100;
}

export function isMetaBotActive(expiresAt: number | undefined | null, now = Date.now()): boolean {
  return expiresAt != null && expiresAt > now;
}

/** undefined = enabled (legacy purchases before toggle existed) */
export function isMetaBotEnabled(enabled: boolean | undefined | null): boolean {
  return enabled !== false;
}

/** Purchased and not manually paused */
export function isMetaBotRunning(
  expiresAt: number | undefined | null,
  enabled: boolean | undefined | null,
  now = Date.now()
): boolean {
  return isMetaBotActive(expiresAt, now) && isMetaBotEnabled(enabled);
}

export function isMetaBotPermanent(expiresAt: number | undefined | null): boolean {
  return expiresAt != null && expiresAt >= META_BOT_PERMANENT_EXPIRY;
}
