/**
 * Balance compartido con el frontend — fusión: producción = 105 % × (2 × producción anterior)
 * Energía escala con producción; reparación = 1 día de producción del tier.
 * Energía diaria por serie (Alpha/Nebula $1.6 · Titan/Void $4.8 · Genesis $8).
 */
export declare const FUSION_PRODUCTION_BONUS = 1.05;
export declare const EVOLUTION_PRODUCTION_MULTIPLIER: number;
export declare const FUSION_NET_BONUS = 1.05;
export declare const EVOLUTION_COST_MULTIPLIER = 1.2;
export declare const EVOLUTION_FUSE_COST_RATE = 0.5;
export declare function calcEvolutionFuseCost(newTierDailyProduction: number): number;
export declare const REPAIR_CYCLE_DAYS = 7;
export declare const REPAIR_CYCLE_MS: number;
/** @deprecated Reparación = producción diaria; escala extra desactivada */
export declare const REPAIR_COST_SCALE = 1;
/** Escala global del coste energético diario (2 × 0.8² = 1.28, −36 % vs escala base) */
export declare const ENERGY_COST_SCALE = 1.28;
/** Días de amortización del tier de entrada: neto diario = precio / días */
export declare const ENTRY_TIER_PAYBACK_DAYS = 35;
/** Precio Andromeda V1 — referencia para escalar energía de series de entrada */
export declare const ENTRY_ENERGY_REFERENCE_PRICE = 50;
export declare const EVOLUTION_POWER_MULTIPLIER = 1.2;
export interface SeriesBaseEconomy {
    production: number;
    energyCost: number;
    repairCost: number;
    price: number;
}
export interface ExplicitTierSpec {
    netProfit: number;
}
export interface SeriesDefinition {
    types: readonly string[];
    energyCost: number;
    basePrice: number;
    startLevel?: number;
    explicitTiers?: ExplicitTierSpec[];
    base?: Omit<SeriesBaseEconomy, 'energyCost' | 'price'>;
}
export interface TierEconomy {
    production: number;
    energyCost: number;
    repairCost: number;
    price: number;
}
export declare function netDailyProfitFromEconomy(economy: Pick<TierEconomy, 'production' | 'energyCost' | 'repairCost'>): number;
export declare function entryNetProfitFromPrice(basePrice: number): number;
export declare function entryEnergyFromPrice(basePrice: number, seriesEnergy: number): number;
export declare function productionFromNetAndEnergy(netProfit: number, energyCost: number): number;
export declare function repairCostFromProduction(production: number): number;
export declare function buildBaseTierEconomy(base: SeriesBaseEconomy | (Omit<SeriesBaseEconomy, 'price'> & {
    price: number;
})): TierEconomy;
export declare function buildTierFromNetAndRepair(netProfit: number, energyCost: number, price: number): TierEconomy;
export declare function buildEvolvedTierEconomy(previous: TierEconomy): TierEconomy;
export declare function evolutionScale(tierIndex: number): number;
export declare function buildTierEconomy(base: SeriesBaseEconomy, tierIndex: number): TierEconomy;
export declare const MACHINE_SERIES_BALANCE: SeriesDefinition[];
export interface MachineConfig {
    type: string;
    level: number;
    price: number;
    production: number;
    energyCost: number;
    repairCost: number;
    wearRate: number;
}
export declare function buildMachineConfigsFromSeries(): Record<string, MachineConfig>;
export declare function getFusionResultConfig(targetType: string): MachineConfig | null;
//# sourceMappingURL=machineBalance.d.ts.map