import { MACHINE_SERIES, getMachineDisplayName, type MachineLine, type MachineSeriesMeta } from './machineLines';
import { INDUSTRIAL_SERIES_ENTRIES } from './industrialMachines';
import type { MachineType } from '../types';

export type Farm3dUploadCategory = 'miners' | 'others';
export type Farm3dSeriesGroup = 'basic' | 'industrial';

const INDUSTRIAL_LINE_SET = new Set<MachineLine>(
  INDUSTRIAL_SERIES_ENTRIES.map((entry) => entry.line)
);

export function isIndustrialLine(line: MachineLine): boolean {
  return INDUSTRIAL_LINE_SET.has(line);
}

export function listSeriesForGroup(group: Farm3dSeriesGroup): MachineSeriesMeta[] {
  return MACHINE_SERIES.filter((series) =>
    group === 'industrial' ? isIndustrialLine(series.line) : !isIndustrialLine(series.line)
  );
}

export function getSeriesMeta(line: MachineLine): MachineSeriesMeta | undefined {
  return MACHINE_SERIES.find((series) => series.line === line);
}

export function formatEvolutionLabel(type: MachineType): string {
  const tierMatch = type.match(/-V(\d+)(?:-Legendary)?$/i);
  const tier = tierMatch ? `V${tierMatch[1]}` : type;
  return `${tier} · ${getMachineDisplayName(type)}`;
}
