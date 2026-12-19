import { MACHINE_CONFIGS } from './machines';

export const HIGH_PRODUCTION_DAILY_MIN = 80;
export const HIGH_PRODUCTION_DAILY_MAX = 200;

/** Bots de alta rentabilidad creados automáticamente cada día (cantidad aleatoria en el rango). */
export const DAILY_HIGH_PRODUCTION_BOT_MIN = 50;
export const DAILY_HIGH_PRODUCTION_BOT_MAX = 200;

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

export function pickHighProductionMachinePreset(): string[] {
  const preset =
    HIGH_PRODUCTION_MACHINE_PRESETS[
      Math.floor(Math.random() * HIGH_PRODUCTION_MACHINE_PRESETS.length)
    ];
  return preset.filter((type) => MACHINE_CONFIGS[type]);
}
