import type { MachineLine } from './machineLines';
import { getMachineLine, getSeriesMetaForType } from './machineLines';
import type { ASIC } from '../types';
import { applyFarm3dDetailToUrl, type Farm3dDetailLevel } from './farmScene3dDetail';
import { getFarm3dLineAssignment } from './farm3dLineModelAssignments';
import { getFarm3dMachineAssignment } from './farm3dMachineModelAssignments';
import type { Farm3dMachinePlacement } from './farmScene3dLayoutStorage';

export type Farm3dRackSource =
  | { kind: 'bundled'; url: string }
  | { kind: 'custom'; modelId: string };

export interface Farm3dSlotLayout {
  id: number;
  position: [number, number, number];
  /** Rotación horizontal (eje Y, radianes). */
  rotationY: number;
  /** Rotación vertical (eje X, radianes). */
  rotationX?: number;
}

export const FARM_3D_ROOM_GLB = '/farm/3d/base.glb';
/** Sala procedural de respaldo si falta base.glb */
export const FARM_3D_ROOM_FALLBACK_GLB = '/farm/3d/room-compact.glb';
/** Panel HUD de producción total (montable en pared). */
export const FARM_3D_PRODUCTION_HUD_GLB = '/farm/3d/production-hud.glb';

/** Encuadre isométrico estilo diorama (Game Dev Tycoon). */
export const FARM_3D_CAMERA = {
  fov: 30,
  /** Grados desde +Z hacia +X (esquina frontal-derecha). */
  azimuthDeg: 40,
  /** Elevación sobre el horizonte. */
  elevationDeg: 36,
  /** Punto de mira: fracción de altura de la sala desde el suelo. */
  lookAtHeightRatio: 0.22,
  /** Margen extra al encuadrar el bounding sphere. */
  padding: 1.18,
  /** Límites de órbita (OrbitControls). */
  minDistanceRatio: 0.28,
  maxDistanceRatio: 2.1,
  minPolarDeg: 8,
  maxPolarDeg: 85,
  /** Desplazamiento vertical máximo del slider (50 = centro) como fracción de altura de sala. */
  heightShiftRatio: 0.48,
} as const;

export const DEFAULT_CAMERA_HEIGHT_PERCENT = 50;

export const FARM_3D_RACK_GLB: Partial<Record<MachineLine, string>> = {
  spark: '/farm/3d/rack-spark.glb',
  nebula: '/farm/3d/rack-nebula.glb',
  andromeda: '/farm/3d/rack-andromeda.glb',
};

/** Modelos GLB por tipo de máquina (prioridad sobre la serie). */
export const FARM_3D_RACK_BY_TYPE: Partial<Record<ASIC['type'], string>> = {
  'Nebula-V4': '/farm/3d/rack-nebula-v4.glb',
  'Nebula-V5': '/farm/3d/rack-nebula-v4.glb',
};

const DEFAULT_RACK_GLB = '/farm/3d/rack-spark.glb';
const FALLBACK_HIGH_TIER_GLB = '/farm/3d/rack-nebula.glb';

/** URL del rack sin sufijo de detalle (base.glb, rack-andromeda.glb, …). */
export function getFarm3dRackBaseUrl(machineType: string): string {
  const byType = FARM_3D_RACK_BY_TYPE[machineType as ASIC['type']];
  if (byType) return byType;

  const line = getMachineLine(machineType);
  if (line && FARM_3D_RACK_GLB[line]) {
    return FARM_3D_RACK_GLB[line]!;
  }

  const meta = getSeriesMetaForType(machineType as ASIC['type']);
  return meta && meta.generation >= 2 ? FALLBACK_HIGH_TIER_GLB : DEFAULT_RACK_GLB;
}

export function resolveFarm3dRackSource(machineType: string): Farm3dRackSource {
  const typeAssignment = getFarm3dMachineAssignment(machineType as ASIC['type']);
  if (typeAssignment) return { kind: 'custom', modelId: typeAssignment };

  const line = getMachineLine(machineType);
  if (line) {
    const assignment = getFarm3dLineAssignment(line);
    if (assignment) return { kind: 'custom', modelId: assignment };
  }
  return { kind: 'bundled', url: getFarm3dRackBaseUrl(machineType) };
}

export function resolveFarm3dRackSourceForAsic(
  machine: Pick<ASIC, 'type' | 'id'>,
  previewCustomModelId: string | null
): Farm3dRackSource {
  if (previewCustomModelId) return { kind: 'custom', modelId: previewCustomModelId };
  return resolveFarm3dRackSource(machine.type);
}

export function resolveFarm3dRackSourceForPlacement(
  placement: Pick<Farm3dMachinePlacement, 'machineType' | 'customModelId'>
): Farm3dRackSource {
  if (placement.customModelId) return { kind: 'custom', modelId: placement.customModelId };
  return resolveFarm3dRackSource(placement.machineType);
}

/** Posiciones manuales (solo room-compact.glb procedural). base.glb usa auto-layout. */
export const FARM_3D_SLOTS: Farm3dSlotLayout[] = [
  { id: 0, position: [-2.5, 0, -1.1], rotationY: 0.35 },
  { id: 1, position: [-2.5, 0, 0], rotationY: 0.3 },
  { id: 2, position: [-2.5, 0, 1.1], rotationY: 0.25 },
  { id: 3, position: [2.5, 0, -1.1], rotationY: -0.35 },
  { id: 4, position: [2.5, 0, 0], rotationY: -0.3 },
  { id: 5, position: [2.5, 0, 1.1], rotationY: -0.25 },
];

export function getFarm3dRackUrl(
  machineType: string,
  machineDetail: Farm3dDetailLevel = 'medium'
): string {
  return applyFarm3dDetailToUrl(getFarm3dRackBaseUrl(machineType), machineDetail);
}

export function pickFarm3dSlots(slotCapacity: number): Farm3dSlotLayout[] {
  return FARM_3D_SLOTS.slice(0, Math.min(slotCapacity, FARM_3D_SLOTS.length));
}
