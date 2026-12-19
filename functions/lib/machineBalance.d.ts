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
export declare const ENTRY_TIER_PAYBACK_DAYS = 60;
/** Factor del coste energético diario (−30 % vs balance base) */
export declare const ENERGY_COST_PLAYER_FACTOR = 0.7;
/** Fracción del coste energético diario (pre-descuento) sumada a la reparación semanal */
export declare const ENERGY_TO_WEEKLY_REPAIR_TRANSFER = 0.3;
/** Precio Andromeda V1 — referencia para escalar energía de series de entrada */
export declare const ENTRY_ENERGY_REFERENCE_PRICE = 50;
/** Precio caja sorpresa industrial ≈ % del minero V1 */
export declare const INDUSTRIAL_SURPRISE_BOX_MACHINE_RATIO = 0.075;
export declare function surpriseBoxPriceForIndustrialV1(machineV1Price: number): number;
export declare const INDUSTRIAL_ENERGY_REFERENCE_PRICE = 300;
export declare const INDUSTRIAL_SERIES_BASE_ENERGY: {
    readonly IronFoundry: 4;
    readonly CoreDrill: 4.3;
    readonly FluxReactor: 4.8;
    readonly SteelForge: 4.6;
    readonly GridMaster: 4.75;
    readonly MegaHash: 4.85;
};
export declare function industrialSeriesEnergyCost(machineV1Price: number, baseEnergy: number): number;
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
    energyFactor?: number;
    repairCostMultiplier?: number;
    /** Energía diaria = producción × factor; reparación semanal compensa (mismo neto/ROI) */
    energyProductionShare?: number;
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
export declare function productionFromNetAndEnergy(netProfit: number, energyCost: number, repairCostMultiplier?: number): number;
export declare function repairCostFromProduction(production: number, repairCostMultiplier?: number): number;
/** −30 % energía diaria; ese coste pasa a reparación semanal (neto/ROI sin cambio) */
export declare function applyEnergyToRepairRebalance(economy: TierEconomy): TierEconomy;
/**
 * Trampa de serie: energía = producción × share; reparación semanal compensa (mismo neto/ROI).
 * Quien solo mira electricidad vs producción no ve el coste real en mantenimiento.
 */
export declare function applyEnergyProductionShareTrap(economy: TierEconomy, productionShare: number): TierEconomy;
export declare function buildBaseTierEconomy(base: SeriesBaseEconomy | (Omit<SeriesBaseEconomy, 'price'> & {
    price: number;
}), repairCostMultiplier?: number): TierEconomy;
export declare function buildTierFromNetAndRepair(netProfit: number, energyCost: number, price: number, repairCostMultiplier?: number): TierEconomy;
export declare function buildEvolvedTierEconomy(previous: TierEconomy, repairCostMultiplier?: number): TierEconomy;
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