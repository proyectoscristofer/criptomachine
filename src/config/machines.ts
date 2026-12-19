import type { MachineConfig, MachineType } from '../types';
import { REPAIR_CYCLE_DAYS, buildMachineConfigsFromSeries, getFusionResultConfig } from './machineBalance';
import { buildIndustrialFusionMap } from './industrialMachines';

export {
  FUSION_PRODUCTION_BONUS,
  FUSION_NET_BONUS,
  EVOLUTION_PRODUCTION_MULTIPLIER,
  EVOLUTION_COST_MULTIPLIER,
  EVOLUTION_FUSE_COST_RATE,
  calcEvolutionFuseCost,
  REPAIR_CYCLE_DAYS,
  REPAIR_COST_SCALE,
  ENERGY_COST_SCALE,
  EVOLUTION_POWER_MULTIPLIER,
  evolutionScale,
  buildTierEconomy,
} from './machineBalance';

/**
 * Configuración de máquinas: fusión → producción = 105 % × (2 × producción anterior).
 * Tier N1 con neto/reparación fijos; niveles superiores calculados en machineBalance.
 */
export const MACHINE_CONFIGS: Record<string, MachineConfig> = buildMachineConfigsFromSeries();

export const FUSION_BY_BASE: Record<string, MachineType> = {
  'Spark-V1': 'Spark-V2',
  'Spark-V2': 'Spark-V3',
  'Spark-V3': 'Spark-V4',
  'Spark-V4': 'Spark-V5',
  'Andromeda-V0': 'Andromeda-V1',
  'Andromeda-V1': 'Andromeda-V2',
  'Andromeda-V2': 'Andromeda-V3',
  'Andromeda-V3': 'Andromeda-V4',
  'Andromeda-V4': 'Andromeda-V5',
  'Nebula-V1': 'Nebula-V2',
  'Nebula-V2': 'Nebula-V3',
  'Nebula-V3': 'Nebula-V4',
  'Nebula-V4': 'Nebula-V5',
  'TitanGrid-V1': 'TitanGrid-V2',
  'TitanGrid-V2': 'TitanGrid-V3',
  'TitanGrid-V3': 'TitanGrid-V4',
  'TitanGrid-V4': 'TitanGrid-V5',
  'VoidRunner-V1': 'VoidRunner-V2',
  'VoidRunner-V2': 'VoidRunner-V3',
  'VoidRunner-V3': 'VoidRunner-V4',
  'VoidRunner-V4': 'VoidRunner-V5',
  'GenesisPrime-V1': 'GenesisPrime-V2',
  'GenesisPrime-V2': 'GenesisPrime-V3',
  'GenesisPrime-V3': 'GenesisPrime-V4',
  'GenesisPrime-V4': 'GenesisPrime-V5',
  ...buildIndustrialFusionMap(),
  'AntMiner-Alpha': 'Fusion-Level2-Alpha',
  'WhatsMiner-Beta': 'Nebula-V2',
};

export const getFusionConfig = (targetType: string): MachineConfig => {
  const config = getFusionResultConfig(targetType);
  if (!config) {
    throw new Error(`Unknown fusion target: ${targetType}`);
  }
  return config;
};

export const calculateNetDailyProfit = (machineType: string): number => {
  const config = MACHINE_CONFIGS[machineType];
  if (!config) return 0;
  const dailyMaintenanceCost = config.repairCost / REPAIR_CYCLE_DAYS;
  return config.production - config.energyCost - dailyMaintenanceCost;
};

export const calculateROI = (machineType: string): number => {
  const netProfit = calculateNetDailyProfit(machineType);
  const config = MACHINE_CONFIGS[machineType];
  if (!config || netProfit <= 0) return 0;
  return Math.ceil(config.price / netProfit);
};

export const VISUAL_ROI = 15;
export const REAL_ROI = 25;
