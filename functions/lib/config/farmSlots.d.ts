export declare const FARM_BASE_SLOTS = 4;
export declare const FARM_SLOT_PRICE_BASE_MCM = 10;
export declare function getFarmExtraSlots(extra?: number | null): number;
export declare function getFarmSlotCapacity(extraSlotsPurchased?: number | null): number;
export declare function getNextFarmSlotPrice(extraSlotsPurchased?: number | null): number;
export declare function canAddMachineToFarm(currentMachineCount: number, extraSlotsPurchased?: number | null): boolean;
//# sourceMappingURL=farmSlots.d.ts.map