/** Motivos de bloqueo de acceso registrados en `users.blockedReason`. */
export const USER_BLOCK_REASON_MULTIACCOUNTS = 'multicuentas';

export const USER_BLOCK_REASONS = {
  MULTIACCOUNTS: USER_BLOCK_REASON_MULTIACCOUNTS,
} as const;

export type UserBlockReason =
  (typeof USER_BLOCK_REASONS)[keyof typeof USER_BLOCK_REASONS];

export function isKnownUserBlockReason(value: string | undefined | null): value is UserBlockReason {
  return value === USER_BLOCK_REASON_MULTIACCOUNTS;
}
