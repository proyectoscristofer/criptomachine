/** Antigüedad mínima de cuenta para enviar MCM a otros jugadores (3 meses ≈ 90 días). */
export const MCM_TRANSFER_MIN_ACCOUNT_AGE_DAYS = 90;
export const MCM_TRANSFER_MIN_ACCOUNT_AGE_MS =
  MCM_TRANSFER_MIN_ACCOUNT_AGE_DAYS * 24 * 60 * 60 * 1000;

export const MCM_TRANSFER_MIN_AMOUNT = 1;
export const MCM_TRANSFER_MAX_AMOUNT = 100_000;

export function roundMcm(value: number): number {
  return Math.round(value * 100) / 100;
}

export function getMcmTransferUnlockAt(createdAt: number | undefined | null): number | null {
  if (!createdAt || !Number.isFinite(createdAt)) return null;
  return createdAt + MCM_TRANSFER_MIN_ACCOUNT_AGE_MS;
}

export function getMcmTransferEligibility(
  createdAt: number | undefined | null,
  options?: { bypassAgeLock?: boolean },
  now = Date.now()
): { allowed: boolean; unlockAt: number | null; daysRemaining: number } {
  if (options?.bypassAgeLock === true) {
    return { allowed: true, unlockAt: getMcmTransferUnlockAt(createdAt), daysRemaining: 0 };
  }
  const unlockAt = getMcmTransferUnlockAt(createdAt);
  if (!unlockAt) {
    return { allowed: false, unlockAt: null, daysRemaining: MCM_TRANSFER_MIN_ACCOUNT_AGE_DAYS };
  }
  if (now >= unlockAt) {
    return { allowed: true, unlockAt, daysRemaining: 0 };
  }
  const daysRemaining = Math.max(1, Math.ceil((unlockAt - now) / (24 * 60 * 60 * 1000)));
  return { allowed: false, unlockAt, daysRemaining };
}
