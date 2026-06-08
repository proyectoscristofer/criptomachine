import { MACHINE_CONFIGS } from './machines';

/** Comisión por enviar un equipo a otra cuenta */
export const TRANSFER_FEE_RATE = 0.1;

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function getMachineCatalogPrice(type: string): number {
  return MACHINE_CONFIGS[type]?.price ?? 0;
}

/** Coste del envío = 10 % del precio de catálogo de la máquina */
export function getMachineTransferFee(type: string): number {
  const price = getMachineCatalogPrice(type);
  return round2(price * TRANSFER_FEE_RATE);
}

export function normalizeTransferEmail(email: string): string {
  return email.trim().toLowerCase();
}
