import { MACHINE_CONFIGS } from './machines';

/** Producción diaria bruta objetivo para granjas simuladas "top". */
export const HIGH_PRODUCTION_DAILY_MIN = 80;
export const HIGH_PRODUCTION_DAILY_MAX = 200;

/** Combinaciones validadas: sum(production) ∈ [80, 200]. */
export const HIGH_PRODUCTION_MACHINE_PRESETS: string[][] = [
  ['Andromeda-V5'],
  ['Nebula-V5'],
  ['TitanGrid-V4'],
  ['TitanGrid-V5'],
  ['VoidRunner-V4'],
  ['GenesisPrime-V3', 'Spark-V3'],
  ['Andromeda-V4', 'Nebula-V3'],
  ['TitanGrid-V3', 'VoidRunner-V3'],
  ['GenesisPrime-V2', 'GenesisPrime-V3'],
  ['VoidRunner-V3', 'Nebula-V4'],
  ['Spark-V5', 'Andromeda-V4', 'Nebula-V2'],
  ['TitanGrid-V2', 'TitanGrid-V3', 'Nebula-V3'],
  ['Andromeda-V3', 'Andromeda-V4', 'Nebula-V2'],
  ['VoidRunner-V2', 'VoidRunner-V3', 'GenesisPrime-V1'],
  ['Nebula-V4', 'Nebula-V3', 'Andromeda-V3'],
  ['GenesisPrime-V1', 'GenesisPrime-V2', 'TitanGrid-V3'],
  ['TitanGrid-V3', 'Nebula-V4', 'Spark-V5'],
  ['Andromeda-V4', 'TitanGrid-V2', 'Nebula-V2'],
  ['VoidRunner-V3', 'GenesisPrime-V2'],
  ['Nebula-V5', 'Spark-V4'],
];

export function sumMachineProduction(types: string[]): number {
  return types.reduce((total, type) => total + (MACHINE_CONFIGS[type]?.production ?? 0), 0);
}

export function pickHighProductionMachinePreset(): string[] {
  const preset =
    HIGH_PRODUCTION_MACHINE_PRESETS[
      Math.floor(Math.random() * HIGH_PRODUCTION_MACHINE_PRESETS.length)
    ];
  return preset.filter((type) => MACHINE_CONFIGS[type]);
}
