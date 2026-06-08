import type { ASIC } from '../types';

export type FarmQuickAccessAction = 'repair' | 'resume';

export function getMachinesNeedingRepair(asics: ASIC[]): ASIC[] {
  return asics.filter((a) => a.status === 'maintenance');
}

export function getMachinesNeedingResume(asics: ASIC[]): ASIC[] {
  return asics.filter((a) => a.disasterPaused && a.status === 'offline');
}

export function getQuickAccessPrimaryAction(asics: ASIC[]): FarmQuickAccessAction | null {
  if (getMachinesNeedingRepair(asics).length > 0) return 'repair';
  if (getMachinesNeedingResume(asics).length > 0) return 'resume';
  return null;
}

export function hasQuickAccessWork(asics: ASIC[]): boolean {
  return getQuickAccessPrimaryAction(asics) != null;
}
