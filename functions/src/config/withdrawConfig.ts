/** 1 MCM = 1 USD */
export const MIN_WITHDRAW_MCM = 20;
export const MAX_WITHDRAW_MCM = 50_000;
export const WITHDRAW_FEE_RATE = 0.1;
/** Tiempo hasta marcar el retiro como procesado */
export const WITHDRAW_PROCESSING_MS = 2 * 60 * 60 * 1000;

export function calcWithdrawFee(amountMcm: number): number {
  return Math.round(amountMcm * WITHDRAW_FEE_RATE * 100) / 100;
}

export function calcWithdrawNet(amountMcm: number): number {
  return Math.round((amountMcm - calcWithdrawFee(amountMcm)) * 100) / 100;
}
