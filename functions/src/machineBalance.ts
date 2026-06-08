/**
 * Balance compartido con el frontend — fusión: producción = 105 % × (2 × producción anterior)
 * Energía escala con producción; reparación = 1 día de producción del tier.
 * Energía diaria por serie (Alpha/Nebula $1.6 · Titan/Void $4.8 · Genesis $8).
 */
export const FUSION_PRODUCTION_BONUS = 1.05;
export const EVOLUTION_PRODUCTION_MULTIPLIER = FUSION_PRODUCTION_BONUS * 2;
export const FUSION_NET_BONUS = FUSION_PRODUCTION_BONUS;
export const EVOLUTION_COST_MULTIPLIER = 1.2;
export const EVOLUTION_FUSE_COST_RATE = 0.5;

export function calcEvolutionFuseCost(newTierDailyProduction: number): number {
  return Math.round(newTierDailyProduction * EVOLUTION_FUSE_COST_RATE * 100) / 100;
}
export const REPAIR_CYCLE_DAYS = 7;
export const REPAIR_CYCLE_MS = REPAIR_CYCLE_DAYS * 24 * 60 * 60 * 1000;
/** @deprecated Reparación = producción diaria; escala extra desactivada */
export const REPAIR_COST_SCALE = 1;
/** Escala global del coste energético diario (2 × 0.8² = 1.28, −36 % vs escala base) */
export const ENERGY_COST_SCALE = 1.28;
/** Días de amortización del tier de entrada: neto diario = precio / días */
export const ENTRY_TIER_PAYBACK_DAYS = 35;
/** Precio Andromeda V1 — referencia para escalar energía de series de entrada */
export const ENTRY_ENERGY_REFERENCE_PRICE = 50;
export const EVOLUTION_POWER_MULTIPLIER = EVOLUTION_COST_MULTIPLIER;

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

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function roundEnergy(n: number): number {
  return Math.round(n * 1000) / 1000;
}

export function netDailyProfitFromEconomy(
  economy: Pick<TierEconomy, 'production' | 'energyCost' | 'repairCost'>
): number {
  return round2(economy.production - economy.energyCost - economy.repairCost / REPAIR_CYCLE_DAYS);
}

function scaleSeriesEnergy(energyCost: number): number {
  return roundEnergy(energyCost * ENERGY_COST_SCALE);
}

export function entryNetProfitFromPrice(basePrice: number): number {
  return round2(basePrice / ENTRY_TIER_PAYBACK_DAYS);
}

export function entryEnergyFromPrice(basePrice: number, seriesEnergy: number): number {
  const ratio = basePrice / ENTRY_ENERGY_REFERENCE_PRICE;
  return scaleSeriesEnergy(seriesEnergy * ratio);
}

export function productionFromNetAndEnergy(netProfit: number, energyCost: number): number {
  return round2(
    ((netProfit + energyCost) * REPAIR_CYCLE_DAYS) / (REPAIR_CYCLE_DAYS - 1)
  );
}

export function repairCostFromProduction(production: number): number {
  return round2(production);
}

export function buildBaseTierEconomy(
  base: SeriesBaseEconomy | (Omit<SeriesBaseEconomy, 'price'> & { price: number })
): TierEconomy {
  const production = round2(base.production);
  return {
    production,
    energyCost: roundEnergy(base.energyCost),
    repairCost: repairCostFromProduction(production),
    price: Math.round(base.price),
  };
}

export function buildTierFromNetAndRepair(
  netProfit: number,
  energyCost: number,
  price: number
): TierEconomy {
  const production = productionFromNetAndEnergy(netProfit, energyCost);
  return {
    production,
    energyCost: roundEnergy(energyCost),
    repairCost: repairCostFromProduction(production),
    price: Math.round(price),
  };
}

function tierPrice(basePrice: number, tierIndex: number): number {
  return Math.round(basePrice * Math.pow(EVOLUTION_COST_MULTIPLIER, tierIndex));
}

export function buildEvolvedTierEconomy(previous: TierEconomy): TierEconomy {
  const production = round2(EVOLUTION_PRODUCTION_MULTIPLIER * previous.production);
  const energyCost = roundEnergy(previous.energyCost * EVOLUTION_PRODUCTION_MULTIPLIER);
  const repairCost = repairCostFromProduction(production);
  const price = Math.round(previous.price * EVOLUTION_COST_MULTIPLIER);
  return { production, energyCost, repairCost, price };
}

export function evolutionScale(tierIndex: number): number {
  return Math.pow(EVOLUTION_COST_MULTIPLIER, tierIndex);
}

export function buildTierEconomy(base: SeriesBaseEconomy, tierIndex: number): TierEconomy {
  let economy = buildBaseTierEconomy(base);
  for (let i = 1; i <= tierIndex; i++) {
    economy = buildEvolvedTierEconomy(economy);
  }
  return economy;
}

export const MACHINE_SERIES_BALANCE: SeriesDefinition[] = [
  {
    types: ['Spark-V1', 'Spark-V2', 'Spark-V3', 'Spark-V4', 'Spark-V5'],
    energyCost: 1,
    basePrice: 18,
    startLevel: 1,
  },
  {
    types: [
      'Andromeda-V0',
      'Andromeda-V1',
      'Andromeda-V2',
      'Andromeda-V3',
      'Andromeda-V4',
      'Andromeda-V5',
    ],
    energyCost: 1,
    basePrice: 50,
    startLevel: 1,
  },
  {
    types: ['Nebula-V1', 'Nebula-V2', 'Nebula-V3', 'Nebula-V4', 'Nebula-V5'],
    energyCost: 1,
    basePrice: 95,
    startLevel: 1,
  },
  {
    types: [
      'TitanGrid-V1',
      'TitanGrid-V2',
      'TitanGrid-V3',
      'TitanGrid-V4',
      'TitanGrid-V5',
    ],
    energyCost: 3,
    basePrice: 150,
    startLevel: 1,
  },
  {
    types: [
      'VoidRunner-V1',
      'VoidRunner-V2',
      'VoidRunner-V3',
      'VoidRunner-V4',
      'VoidRunner-V5',
    ],
    energyCost: 3,
    basePrice: 220,
    startLevel: 1,
  },
  {
    types: [
      'GenesisPrime-V1',
      'GenesisPrime-V2',
      'GenesisPrime-V3',
      'GenesisPrime-V4',
      'GenesisPrime-V5',
    ],
    energyCost: 5,
    basePrice: 300,
    startLevel: 1,
  },
];

export interface MachineConfig {
  type: string;
  level: number;
  price: number;
  production: number;
  energyCost: number;
  repairCost: number;
  wearRate: number;
}

export function buildMachineConfigsFromSeries(): Record<string, MachineConfig> {
  const configs: Record<string, MachineConfig> = {};

  for (const series of MACHINE_SERIES_BALANCE) {
    let economy: TierEconomy | null = null;
    const entryEnergy =
      series.basePrice < ENTRY_ENERGY_REFERENCE_PRICE
        ? entryEnergyFromPrice(series.basePrice, series.energyCost)
        : scaleSeriesEnergy(series.energyCost);

    series.types.forEach((type, tierIndex) => {
      const price = tierPrice(series.basePrice, tierIndex);
      const energyCost = tierIndex === 0 ? entryEnergy : economy!.energyCost;

      if (tierIndex === 0 && (series.explicitTiers?.[0] || series.basePrice > 0)) {
        const netProfit =
          series.explicitTiers?.[0]?.netProfit ?? entryNetProfitFromPrice(series.basePrice);
        economy = buildTierFromNetAndRepair(netProfit, entryEnergy, price);
      } else if (tierIndex === 0 && series.base) {
        economy = buildBaseTierEconomy({
          ...series.base,
          energyCost,
          price,
        });
      } else if (economy) {
        economy = buildEvolvedTierEconomy(economy);
        economy = { ...economy, price };
      } else {
        throw new Error(`Series ${type}: sin economía para tier ${tierIndex}`);
      }

      configs[type] = {
        type,
        level: (series.startLevel ?? 1) + tierIndex,
        wearRate: 0.2,
        ...economy,
      };
    });
  }

  configs['AntMiner-Alpha'] = { ...configs['Andromeda-V0'], type: 'AntMiner-Alpha' };
  configs['Fusion-Level2-Alpha'] = {
    ...configs['Andromeda-V1'],
    type: 'Fusion-Level2-Alpha',
  };
  configs['WhatsMiner-Beta'] = { ...configs['Nebula-V1'], type: 'WhatsMiner-Beta' };
  configs['Fusion-Level2-Beta'] = { ...configs['Nebula-V2'], type: 'Fusion-Level2-Beta' };

  return configs;
}

export function getFusionResultConfig(targetType: string): MachineConfig | null {
  return buildMachineConfigsFromSeries()[targetType] ?? null;
}
