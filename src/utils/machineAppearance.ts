import type { ASIC } from '../types';
import { WEAR_PER_CLAIM } from './asicEconomy';

/** Días (reclamaciones) restantes para mostrar sprite sucio */
export const DIRTY_MACHINE_DAYS_THRESHOLD = 2;

/** Días hasta requerir mantenimiento (misma lógica que machineStats.daysUntilBroken) */
export function daysUntilMaintenance(asic: Pick<ASIC, 'durability'>): number {
  if (asic.durability <= 5) return 0;
  return Math.ceil((asic.durability - 5) / WEAR_PER_CLAIM);
}

export function shouldShowDirtyMachine(asic: Pick<ASIC, 'durability' | 'status'>): boolean {
  const daysLeft = daysUntilMaintenance(asic);
  return daysLeft <= DIRTY_MACHINE_DAYS_THRESHOLD;
}
