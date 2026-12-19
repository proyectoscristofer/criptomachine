import { MACHINE_CONFIGS } from './machines';
import { MACHINE_SERIES } from './machineLines';

export interface SimPlayerMachineGroup {
  line: string;
  label: string;
  types: string[];
}

/** ASIC por línea y tier (V0–V5) para jugadores simulados. */
export function getSimPlayerMachineGroups(): SimPlayerMachineGroup[] {
  return MACHINE_SERIES.map((s) => ({
    line: s.line,
    label: s.label,
    types: s.tiers.filter((t) => MACHINE_CONFIGS[t]),
  })).filter((g) => g.types.length > 0);
}

export function filterValidSimMachineTypes(types: string[]): string[] {
  return types.filter((t) => MACHINE_CONFIGS[t]);
}
