import i18n from '../i18n';

/** Mensaje legible para el historial de retiros (p. ej. IP no autorizada en NOWPayments). */
export function formatWithdrawalFailureReason(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return trimmed;

  const invalidIpMatch = trimmed.match(/Invalid\s+IP\s*[-–—]\s*([^\s\]]+)/i);
  if (invalidIpMatch || /invalid\s+ip/i.test(trimmed)) {
    const ip = invalidIpMatch?.[1] ?? '';
    return i18n.t('withdraw.failureInvalidIp', { ip });
  }

  return trimmed;
}
