import { MACHINE_SERIES } from './machineLines';
import { FARM_3D_RACK_GLB, getFarm3dRackBaseUrl } from './farmScene3d';
import { getFarm3dLineAssignments } from './farm3dLineModelAssignments';
import type { Farm3dCustomModelMeta } from './farm3dCustomModelStorage';
import type { MachineLine } from './machineLines';
import type { MachineType } from '../types';

/** GLB de rack incluidos en public/farm/3d (sin variantes low/high ni _originals). */
export const FARM_3D_BUNDLED_RACK_GLBS = new Set([
  'rack-spark.glb',
  'rack-nebula.glb',
  'rack-andromeda.glb',
  'rack-nebula-v4.glb',
]);

export interface Farm3dLineRackStatus {
  line: MachineLine;
  label: string;
  glbFile: string;
  hasDedicatedRack: boolean;
  bundledAvailable: boolean;
  assignedModelId: string | null;
  assignedModel: Farm3dCustomModelMeta | null;
  isCovered: boolean;
}

export interface Farm3dMachineModelStatus {
  type: MachineType;
  line: MachineLine;
  lineLabel: string;
  runtimeGlb: string;
  customModel: Farm3dCustomModelMeta | null;
}

function glbFileFromUrl(url: string): string {
  return url.replace('/farm/3d/', '');
}

function normalizeModelKey(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '');
}

export function resolveMachineTypeFromModelName(modelName: string): MachineType | null {
  const key = normalizeModelKey(modelName);
  for (const series of MACHINE_SERIES) {
    for (const type of series.tiers) {
      if (normalizeModelKey(type) === key) return type;
    }
  }
  return null;
}

export function hasFarm3dCustomModelForType(
  type: MachineType,
  customModels: Farm3dCustomModelMeta[]
): boolean {
  return customModels.some((model) => matchCustomModelToType(model, type));
}

export function countFarm3dCustomModelsForSeries(
  line: MachineLine,
  customModels: Farm3dCustomModelMeta[]
): { uploaded: number; total: number } {
  const series = MACHINE_SERIES.find((item) => item.line === line);
  if (!series) return { uploaded: 0, total: 0 };
  const uploaded = series.tiers.filter((type) =>
    hasFarm3dCustomModelForType(type, customModels)
  ).length;
  return { uploaded, total: series.tiers.length };
}

function matchCustomModelToType(
  model: Farm3dCustomModelMeta,
  type: MachineType
): boolean {
  if (model.category !== 'miners') return false;
  return normalizeModelKey(model.name) === normalizeModelKey(type);
}

function findModelById(
  models: Farm3dCustomModelMeta[],
  modelId: string | null
): Farm3dCustomModelMeta | null {
  if (!modelId) return null;
  return models.find((model) => model.id === modelId) ?? null;
}

export function buildFarm3dLineRackInventory(
  customModels: Farm3dCustomModelMeta[] = []
): Farm3dLineRackStatus[] {
  const assignments = getFarm3dLineAssignments();

  return MACHINE_SERIES.map((series) => {
    const repType = series.tiers[0];
    const url = getFarm3dRackBaseUrl(repType);
    const glbFile = glbFileFromUrl(url);
    const dedicatedUrl = FARM_3D_RACK_GLB[series.line];
    const hasDedicatedRack = dedicatedUrl != null && glbFileFromUrl(dedicatedUrl) === glbFile;
    const assignedModelId = assignments[series.line] ?? null;
    const assignedModel = findModelById(customModels, assignedModelId);

    return {
      line: series.line,
      label: series.label,
      glbFile,
      hasDedicatedRack,
      bundledAvailable: FARM_3D_BUNDLED_RACK_GLBS.has(glbFile),
      assignedModelId,
      assignedModel,
      isCovered: hasDedicatedRack || assignedModelId != null,
    };
  });
}

export function buildFarm3dMachineModelInventory(
  customModels: Farm3dCustomModelMeta[]
): Farm3dMachineModelStatus[] {
  const minerModels = customModels.filter((model) => model.category === 'miners');

  return MACHINE_SERIES.flatMap((series) =>
    series.tiers.map((type) => {
      const customModel =
        minerModels.find((model) => matchCustomModelToType(model, type)) ?? null;

      return {
        type,
        line: series.line,
        lineLabel: series.label,
        runtimeGlb: glbFileFromUrl(getFarm3dRackBaseUrl(type)),
        customModel,
      };
    })
  );
}

export function summarizeFarm3dModelInventory(
  customModels: Farm3dCustomModelMeta[]
): {
  lineRacks: Farm3dLineRackStatus[];
  machines: Farm3dMachineModelStatus[];
  coveredLineCount: number;
  totalLineCount: number;
  customMachineCount: number;
  totalMachineCount: number;
  missingLines: Farm3dLineRackStatus[];
  missingMachines: Farm3dMachineModelStatus[];
  availableMachines: Farm3dMachineModelStatus[];
} {
  const lineRacks = buildFarm3dLineRackInventory(customModels);
  const machines = buildFarm3dMachineModelInventory(customModels);

  const coveredLineCount = lineRacks.filter((line) => line.isCovered).length;
  const customMachineCount = machines.filter((machine) => machine.customModel != null).length;
  const missingLines = lineRacks.filter((line) => !line.isCovered);
  const missingMachines = machines.filter((machine) => machine.customModel == null);
  const availableMachines = machines.filter((machine) => machine.customModel != null);

  return {
    lineRacks,
    machines,
    coveredLineCount,
    totalLineCount: lineRacks.length,
    customMachineCount,
    totalMachineCount: machines.length,
    missingLines,
    missingMachines,
    availableMachines,
  };
}
