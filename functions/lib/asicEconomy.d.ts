/** Cada reparación reduce la rentabilidad neta un 2 % (acumulativo) */
export declare const REPAIR_PROFIT_PENALTY = 0.98;
/** Cada reparación reduce la durabilidad máxima un 2 % (acumulativo) */
export declare const REPAIR_MAX_DURABILITY_PENALTY = 0.98;
export declare const DEFAULT_MAX_DURABILITY = 100;
export declare const WEAR_PER_CLAIM: number;
export declare function applyClaimWear(asic: {
    status: string;
    disasterPaused?: boolean;
    durability: number;
}): void;
interface AsicEconomyFields {
    type: string;
    energyCost: number;
    production: number;
    profitMultiplier?: number;
}
interface AsicRepairFields extends AsicEconomyFields {
    durability: number;
    maxDurability?: number;
}
export declare function baseNetDailyProfit(type: string): number;
export declare function syncFarmEconomyFromConfig<T extends {
    asics: AsicEconomyFields[];
}>(farm: T): T & {
    totalProduction: number;
    totalEnergyCost: number;
};
export declare function syncAsicEconomyFromConfig<T extends AsicEconomyFields>(asic: T): T;
export declare function applyRepairPenalties<T extends AsicRepairFields>(asic: T): T;
export {};
//# sourceMappingURL=asicEconomy.d.ts.map