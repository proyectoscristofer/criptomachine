import type { MachineConfig } from '../types';

/**
 * Al fusionar 2 máquinas del mismo tier, la evolución produce
 * 105 % × (2 × producción del tier anterior).
 * Energía escala igual que la producción; reparación = 1 día de producción del tier.
 * Energía diaria por serie (Alpha/Nebula $1.6 · Titan/Void $4.8 · Genesis $8).
 * Solo el tier de entrada (N1) tiene neto fijo; el resto evoluciona por fórmula.
 */
export const FUSION_PRODUCTION_BONUS = 1.05;
/** Multiplicador bruto de producción y energía por fusión */
export const EVOLUTION_PRODUCTION_MULTIPLIER = FUSION_PRODUCTION_BONUS * 2;
/** @deprecated Alias — la bonificación aplica a producción bruta, no neto */
export const FUSION_NET_BONUS = FUSION_PRODUCTION_BONUS;
export const EVOLUTION_COST_MULTIPLIER = 1.2;
/** Coste de fusionar/evolucionar = 50 % de la producción diaria del tier nuevo */
export const EVOLUTION_FUSE_COST_RATE = 0.5;

export function calcEvolutionFuseCost(newTierDailyProduction: number): number {
  return Math.round(newTierDailyProduction * EVOLUTION_FUSE_COST_RATE * 100) / 100;
}
/** Días entre reparaciones obligatorias */
export const REPAIR_CYCLE_DAYS = 7;
/** @deprecated Reparación = producción diaria; escala extra desactivada */
export const REPAIR_COST_SCALE = 1;
/** Escala global del coste energético diario (2 × 0.8² = 1.28, −36 % vs escala base) */
export const ENERGY_COST_SCALE = 1.28;
/** Días de amortización del tier de entrada: neto diario = precio / días */
export const ENTRY_TIER_PAYBACK_DAYS = 60;
/** Factor del coste energético diario (−30 % vs balance base) */
export const ENERGY_COST_PLAYER_FACTOR = 0.7;
/** Fracción del coste energético diario (pre-descuento) sumada a la reparación semanal */
export const ENERGY_TO_WEEKLY_REPAIR_TRANSFER = 0.3;
/** Precio Andromeda V1 — referencia para escalar energía de series de entrada */
export const ENTRY_ENERGY_REFERENCE_PRICE = 50;

/** Precio caja sorpresa industrial ≈ % del minero V1 (Genesis-Prime caja 9 / máquina 300 ≈ 3 %) */
export const INDUSTRIAL_SURPRISE_BOX_MACHINE_RATIO = 0.075;

export function surpriseBoxPriceForIndustrialV1(machineV1Price: number): number {
  return Math.round(machineV1Price * INDUSTRIAL_SURPRISE_BOX_MACHINE_RATIO);
}

/** Genesis-Prime V1 — referencia energética para series industriales Gen 6+ */
export const INDUSTRIAL_ENERGY_REFERENCE_PRICE = 300;

/** Consumo base por línea industrial (escala con precio V1). Rampa ~32–36 % de producción (tope Genesis). */
export const INDUSTRIAL_SERIES_BASE_ENERGY = {
  IronFoundry: 4.0,
  CoreDrill: 4.3,
  FluxReactor: 4.8,
  SteelForge: 4.6,
  GridMaster: 4.75,
  MegaHash: 4.85,
} as const;

/**
 * Energía diaria base (antes de ENERGY_COST_SCALE) escalada al precio V1.
 * Reparación por defecto = 1 día de producción; series con repairCostMultiplier > 1
 * compensan rentabilidad aparente (menor energía en tienda, más sink en reparación).
 */
export function industrialSeriesEnergyCost(
  machineV1Price: number,
  baseEnergy: number
): number {
  return round2(baseEnergy * (machineV1Price / INDUSTRIAL_ENERGY_REFERENCE_PRICE));
}

/** @deprecated Usar FUSION_NET_BONUS — mantener alias para compatibilidad */
export const EVOLUTION_POWER_MULTIPLIER = EVOLUTION_COST_MULTIPLIER;

export interface SeriesBaseEconomy {
  production: number;
  energyCost: number;
  repairCost: number;
  price: number;
}

/** Beneficio neto diario del tier de entrada (reparación = 1 día de producción) */
export interface ExplicitTierSpec {
  netProfit: number;
}

export interface SeriesDefinition {
  types: readonly string[];
  /** Coste energía diario de toda la serie */
  energyCost: number;
  /** Precio del primer tier (los siguientes × EVOLUTION_COST_MULTIPLIER) */
  basePrice: number;
  startLevel?: number;
  /** Solo tier de entrada (N1): neto fijo; N2+ evolucionan por fórmula */
  explicitTiers?: ExplicitTierSpec[];
  /** Economía del primer tier cuando no hay explicitTiers */
  base?: Omit<SeriesBaseEconomy, 'energyCost' | 'price'>;
  /** < 1 reduce consumo eléctrico mostrado en tienda */
  energyFactor?: number;
  /** Reparación = producción × factor (default 1). > 1 favorece la plataforma */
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

/** Neto diario del tier de entrada coherente con el precio de compra */
export function entryNetProfitFromPrice(basePrice: number): number {
  return round2(basePrice / ENTRY_TIER_PAYBACK_DAYS);
}

/** Energía del tier de entrada escalada al precio (Spark 18 MCM ≈ 36 % de Andromeda) */
export function entryEnergyFromPrice(basePrice: number, seriesEnergy: number): number {
  const ratio = basePrice / ENTRY_ENERGY_REFERENCE_PRICE;
  return scaleSeriesEnergy(seriesEnergy * ratio);
}

/** Producción diaria coherente con neto, energía y reparación = 1 día de producción */
export function productionFromNetAndEnergy(
  netProfit: number,
  energyCost: number,
  repairCostMultiplier = 1
): number {
  const repairWeight = Math.min(repairCostMultiplier, REPAIR_CYCLE_DAYS - 0.01);
  return round2(
    ((netProfit + energyCost) * REPAIR_CYCLE_DAYS) / (REPAIR_CYCLE_DAYS - repairWeight)
  );
}

export function repairCostFromProduction(production: number, repairCostMultiplier = 1): number {
  return round2(production * repairCostMultiplier);
}

/** −30 % energía diaria; ese coste pasa a reparación semanal (neto/ROI sin cambio) */
export function applyEnergyToRepairRebalance(economy: TierEconomy): TierEconomy {
  const energyFull = economy.energyCost;
  const repairBonus = round2(
    energyFull * ENERGY_TO_WEEKLY_REPAIR_TRANSFER * REPAIR_CYCLE_DAYS
  );
  return {
    ...economy,
    energyCost: roundEnergy(energyFull * ENERGY_COST_PLAYER_FACTOR),
    repairCost: round2(economy.repairCost + repairBonus),
  };
}

/** Trampa de serie: energía = producción × share; reparación compensa el neto */
export function applyEnergyProductionShareTrap(
  economy: TierEconomy,
  productionShare: number
): TierEconomy {
  const net = netDailyProfitFromEconomy(economy);
  const energyCost = roundEnergy(economy.production * productionShare);
  const repairCost = round2(
    Math.max(0.01, (economy.production - energyCost - net) * REPAIR_CYCLE_DAYS)
  );
  return { ...economy, energyCost, repairCost };
}

export function buildBaseTierEconomy(
  base: SeriesBaseEconomy | (Omit<SeriesBaseEconomy, 'price'> & { price: number }),
  repairCostMultiplier = 1
): TierEconomy {
  const production = round2(base.production);
  return applyEnergyToRepairRebalance({
    production,
    energyCost: roundEnergy(base.energyCost),
    repairCost: repairCostFromProduction(production, repairCostMultiplier),
    price: Math.round(base.price),
  });
}

export function buildTierFromNetAndRepair(
  netProfit: number,
  energyCost: number,
  price: number,
  repairCostMultiplier = 1
): TierEconomy {
  const production = productionFromNetAndEnergy(netProfit, energyCost, repairCostMultiplier);
  return applyEnergyToRepairRebalance({
    production,
    energyCost: roundEnergy(energyCost),
    repairCost: repairCostFromProduction(production, repairCostMultiplier),
    price: Math.round(price),
  });
}

function tierPrice(basePrice: number, tierIndex: number): number {
  return Math.round(basePrice * Math.pow(EVOLUTION_COST_MULTIPLIER, tierIndex));
}

/**
 * Tier siguiente: producción = 105 % × (2 × producción anterior).
 * Energía escala igual; reparación = 1 día de producción del tier.
 */
export function buildEvolvedTierEconomy(
  previous: TierEconomy,
  repairCostMultiplier = 1
): TierEconomy {
  const production = round2(EVOLUTION_PRODUCTION_MULTIPLIER * previous.production);
  const energyFull = roundEnergy(
    (previous.energyCost / ENERGY_COST_PLAYER_FACTOR) * EVOLUTION_PRODUCTION_MULTIPLIER
  );
  const repairCost = repairCostFromProduction(production, repairCostMultiplier);
  const price = Math.round(previous.price * EVOLUTION_COST_MULTIPLIER);
  return applyEnergyToRepairRebalance({
    production,
    energyCost: energyFull,
    repairCost,
    price,
  });
}

/** @deprecated Usar buildBaseTierEconomy / buildEvolvedTierEconomy */
export function evolutionScale(tierIndex: number): number {
  return Math.pow(EVOLUTION_COST_MULTIPLIER, tierIndex);
}

/** @deprecated Usar buildBaseTierEconomy / buildEvolvedTierEconomy */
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
    energyProductionShare: 0.25,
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
  {
    types: ['IronFoundry-V1', 'IronFoundry-V2', 'IronFoundry-V3', 'IronFoundry-V4', 'IronFoundry-V5'],
    energyCost: industrialSeriesEnergyCost(380, INDUSTRIAL_SERIES_BASE_ENERGY.IronFoundry),
    basePrice: 380,
    startLevel: 1,
  },
  {
    types: ['CoreDrill-V1', 'CoreDrill-V2', 'CoreDrill-V3', 'CoreDrill-V4', 'CoreDrill-V5'],
    energyCost: industrialSeriesEnergyCost(420, INDUSTRIAL_SERIES_BASE_ENERGY.CoreDrill),
    basePrice: 420,
    startLevel: 1,
  },
  {
    types: ['FluxReactor-V1', 'FluxReactor-V2', 'FluxReactor-V3', 'FluxReactor-V4', 'FluxReactor-V5'],
    energyCost: industrialSeriesEnergyCost(460, INDUSTRIAL_SERIES_BASE_ENERGY.FluxReactor),
    basePrice: 460,
    startLevel: 1,
    energyFactor: 0.72,
    repairCostMultiplier: 1.42,
  },
  {
    types: ['SteelForge-V1', 'SteelForge-V2', 'SteelForge-V3', 'SteelForge-V4', 'SteelForge-V5'],
    energyCost: industrialSeriesEnergyCost(500, INDUSTRIAL_SERIES_BASE_ENERGY.SteelForge),
    basePrice: 500,
    startLevel: 1,
  },
  {
    types: ['GridMaster-V1', 'GridMaster-V2', 'GridMaster-V3', 'GridMaster-V4', 'GridMaster-V5'],
    energyCost: industrialSeriesEnergyCost(540, INDUSTRIAL_SERIES_BASE_ENERGY.GridMaster),
    basePrice: 540,
    startLevel: 1,
  },
  {
    types: ['MegaHash-V1', 'MegaHash-V2', 'MegaHash-V3', 'MegaHash-V4', 'MegaHash-V5'],
    energyCost: industrialSeriesEnergyCost(580, INDUSTRIAL_SERIES_BASE_ENERGY.MegaHash),
    basePrice: 580,
    startLevel: 1,
  },
];

export function buildMachineConfigsFromSeries(): Record<string, MachineConfig> {
  const configs: Record<string, MachineConfig> = {};

  for (const series of MACHINE_SERIES_BALANCE) {
    let economy: TierEconomy | null = null;
    const repairMult = series.repairCostMultiplier ?? 1;
    const scaledSeriesEnergy = scaleSeriesEnergy(series.energyCost * (series.energyFactor ?? 1));
    const entryEnergy =
      series.basePrice < ENTRY_ENERGY_REFERENCE_PRICE
        ? entryEnergyFromPrice(series.basePrice, series.energyCost * (series.energyFactor ?? 1))
        : scaledSeriesEnergy;

    series.types.forEach((type, tierIndex) => {
      const price = tierPrice(series.basePrice, tierIndex);
      const energyCost = tierIndex === 0 ? entryEnergy : economy!.energyCost;

      if (tierIndex === 0 && (series.explicitTiers?.[0] || series.basePrice > 0)) {
        const netProfit =
          series.explicitTiers?.[0]?.netProfit ?? entryNetProfitFromPrice(series.basePrice);
        economy = buildTierFromNetAndRepair(netProfit, entryEnergy, price, repairMult);
      } else if (tierIndex === 0 && series.base) {
        economy = buildBaseTierEconomy(
          {
            ...series.base,
            energyCost,
            price,
          },
          repairMult
        );
      } else if (economy) {
        economy = buildEvolvedTierEconomy(economy, repairMult);
        economy = { ...economy, price };
      } else {
        throw new Error(`Series ${type}: sin economía para tier ${tierIndex}`);
      }

      if (series.energyProductionShare != null) {
        economy = applyEnergyProductionShareTrap(economy, series.energyProductionShare);
      }

      configs[type] = {
        type: type as MachineConfig['type'],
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
  const configs = buildMachineConfigsFromSeries();
  return configs[targetType] ?? null;
}
