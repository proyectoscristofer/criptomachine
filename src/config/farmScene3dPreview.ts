import type { MachineType } from '../types';
import type { ASIC } from '../types';
import type { MachineLine } from './machineLines';
import { getMachineDisplayName } from './machineLines';
import { FARM_3D_RACK_GLB } from './farmScene3d';

export const FARM_3D_PREVIEW_ID_PREFIX = 'farm-3d-preview-';

/** Tipo representativo por línea con modelo GLB en la granja 3D. */
const PREVIEW_TYPE_BY_LINE: Partial<Record<MachineLine, MachineType>> = {
  spark: 'Spark-V5',
  nebula: 'Nebula-V5',
  andromeda: 'Andromeda-V5',
};

export interface Farm3dPreviewOption {
  type: MachineType;
  line: MachineLine;
  label: string;
}

/** Entrada de vista previa en el editor (base 3D sin slot real). */
export interface Farm3dPreviewEntry {
  type: MachineType;
  label: string;
  customModelId?: string;
}

export function listFarm3dPreviewOptions(): Farm3dPreviewOption[] {
  return (Object.keys(FARM_3D_RACK_GLB) as MachineLine[])
    .map((line) => {
      const type = PREVIEW_TYPE_BY_LINE[line];
      if (!type) return null;
      return {
        type,
        line,
        label: getMachineDisplayName(type),
      };
    })
    .filter((entry): entry is Farm3dPreviewOption => entry !== null);
}

export function isFarm3dPreviewAsic(machine: Pick<ASIC, 'id'>): boolean {
  return machine.id.startsWith(FARM_3D_PREVIEW_ID_PREFIX);
}

export function getFarm3dPreviewCustomModelId(machine: Pick<ASIC, 'id'>): string | null {
  if (!isFarm3dPreviewAsic(machine)) return null;
  const match = machine.id.match(/@m:([^@]+)$/);
  return match?.[1] ?? null;
}

export function createFarm3dPreviewAsic(entry: Farm3dPreviewEntry, index: number): ASIC {
  const now = Date.now();
  const idSuffix = entry.customModelId
    ? `${entry.type}@m:${entry.customModelId}`
    : entry.type;
  return {
    id: `${FARM_3D_PREVIEW_ID_PREFIX}${index}-${idSuffix}`,
    type: entry.type,
    level: 1,
    status: 'active',
    durability: 100,
    energyCost: 0,
    production: 0,
    lastClaim: now,
    createdAt: now,
    boughtAt: now,
  };
}

export function buildFarmSceneAsicsWithPreviews(
  asics: ASIC[],
  previewEntries: Farm3dPreviewEntry[],
  slotCapacity: number
): ASIC[] {
  const merged = [...asics];
  let previewIndex = 0;
  for (const entry of previewEntries) {
    if (merged.length >= slotCapacity) break;
    merged.push(createFarm3dPreviewAsic(entry, previewIndex));
    previewIndex += 1;
  }
  return merged;
}
