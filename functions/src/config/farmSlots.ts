export const FARM_BASE_SLOTS = 4;
export const FARM_SLOT_PRICE_BASE_MCM = 10;

export function getFarmExtraSlots(extra?: number | null): number {
  return extra != null && extra > 0 ? Math.floor(extra) : 0;
}

export function getFarmSlotCapacity(extraSlotsPurchased?: number | null): number {
  return FARM_BASE_SLOTS + getFarmExtraSlots(extraSlotsPurchased);
}

export function getNextFarmSlotPrice(extraSlotsPurchased?: number | null): number {
  const extra = getFarmExtraSlots(extraSlotsPurchased);
  return FARM_SLOT_PRICE_BASE_MCM * 2 ** extra;
}

export function canAddMachineToFarm(
  currentMachineCount: number,
  extraSlotsPurchased?: number | null
): boolean {
  return currentMachineCount < getFarmSlotCapacity(extraSlotsPurchased);
}
