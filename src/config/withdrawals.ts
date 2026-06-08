/** 1 MCM = 1 USD — reglas de retiro (espejo del backend) */
import i18n from '../i18n';

export const MIN_WITHDRAW_MCM = 20;
export const WITHDRAW_FEE_RATE = 0.1;
export const WITHDRAW_PROCESSING_MS = 2 * 60 * 60 * 1000;
/** Modo local: plazo acortado para probar el flujo */
export const DEV_WITHDRAW_PROCESSING_MS = 15_000;

export function calcWithdrawFee(amountMcm: number): number {
  return Math.round(amountMcm * WITHDRAW_FEE_RATE * 100) / 100;
}

export function calcWithdrawNet(amountMcm: number): number {
  return Math.round((amountMcm - calcWithdrawFee(amountMcm)) * 100) / 100;
}

export function formatProcessingDelay(ms: number = WITHDRAW_PROCESSING_MS): string {
  const hours = ms / (60 * 60 * 1000);
  if (hours >= 1) return `${hours} ${i18n.t('ui.common.hours')}`;
  return `${Math.round(ms / 60_000)} ${i18n.t('ui.common.minutes')}`;
}
