import type { MachineType } from '../types';
import type { Farm3dSlotLayout } from './farmScene3d';

export interface Farm3dMachinePlacement {
  machineType: MachineType;
  /** Modelo GLB custom de la biblioteca (opcional). */
  customModelId?: string;
  /** Índice de slot en la granja (0-based). */
  slotId: number;
  position: [number, number, number];
  /** Rotación horizontal — eje Y (rad). */
  rotationY: number;
  /** Rotación vertical — eje X (rad). */
  rotationX?: number;
}

const STORAGE_KEY = 'mcm-farm-3d-placements-v1';

function placementIdentity(placement: Pick<Farm3dMachinePlacement, 'machineType' | 'customModelId'>): string {
  return placement.customModelId ?? placement.machineType;
}

export function placementKey(placement: Pick<Farm3dMachinePlacement, 'machineType' | 'customModelId' | 'slotId'>): string {
  return `${placementIdentity(placement)}::${placement.slotId}`;
}

function parsePlacement(raw: unknown): Farm3dMachinePlacement | null {
  if (!raw || typeof raw !== 'object') return null;
  const item = raw as Partial<Farm3dMachinePlacement>;
  if (typeof item.machineType !== 'string') return null;
  if (typeof item.slotId !== 'number' || !Number.isFinite(item.slotId)) return null;
  if (!Array.isArray(item.position) || item.position.length !== 3) return null;
  if (typeof item.rotationY !== 'number' || !Number.isFinite(item.rotationY)) return null;
  const rotationX =
    typeof item.rotationX === 'number' && Number.isFinite(item.rotationX) ? item.rotationX : 0;
  const position = item.position.map((v) => Number(v)) as [number, number, number];
  if (position.some((v) => !Number.isFinite(v))) return null;
  return {
    machineType: item.machineType as MachineType,
    customModelId: typeof item.customModelId === 'string' ? item.customModelId : undefined,
    slotId: Math.max(0, Math.floor(item.slotId)),
    position,
    rotationY: item.rotationY,
    rotationX,
  };
}

export function loadFarm3dPlacements(): Farm3dMachinePlacement[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.map(parsePlacement).filter((item): item is Farm3dMachinePlacement => item !== null);
  } catch {
    return [];
  }
}

export function saveFarm3dPlacements(placements: Farm3dMachinePlacement[]): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(placements));
}

export function upsertFarm3dPlacement(placement: Farm3dMachinePlacement): Farm3dMachinePlacement[] {
  const key = placementKey(placement);
  const next = loadFarm3dPlacements().filter((item) => placementKey(item) !== key);
  next.push(placement);
  saveFarm3dPlacements(next);
  return next;
}

export function removeFarm3dPlacement(
  machineType: MachineType,
  slotId: number,
  customModelId?: string | null
): Farm3dMachinePlacement[] {
  const key = placementKey({ machineType, slotId, customModelId: customModelId ?? undefined });
  const next = loadFarm3dPlacements().filter((item) => placementKey(item) !== key);
  saveFarm3dPlacements(next);
  return next;
}

export function clearFarm3dPlacements(): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.removeItem(STORAGE_KEY);
}

export function exportFarm3dPlacementsJson(placements: Farm3dMachinePlacement[]): string {
  return JSON.stringify(placements, null, 2);
}

export function mergeFarm3dPlacements(
  saved: Farm3dMachinePlacement[],
  draft: Farm3dMachinePlacement | null
): Farm3dMachinePlacement[] {
  if (!draft) return saved;
  const key = placementKey(draft);
  return [...saved.filter((item) => placementKey(item) !== key), draft];
}

export function createPlacementFromSlot(
  machineType: MachineType,
  slotId: number,
  layoutSlots: Farm3dSlotLayout[],
  customModelId?: string
): Farm3dMachinePlacement {
  const slot = layoutSlots[slotId] ?? layoutSlots[0];
  return {
    machineType,
    customModelId,
    slotId,
    position: slot ? [...slot.position] : [0, 0, 0],
    rotationY: slot?.rotationY ?? 0,
    rotationX: 0,
  };
}

export function findFarm3dPlacement(
  placements: Farm3dMachinePlacement[],
  machineType: string,
  slotId: number,
  customModelId?: string | null
): Farm3dMachinePlacement | undefined {
  return placements.find(
    (item) =>
      item.machineType === machineType &&
      item.slotId === slotId &&
      (item.customModelId ?? null) === (customModelId ?? null)
  );
}

export function resolveSlotTransformForClone(
  sourceSlotId: number,
  layoutSlots: Farm3dSlotLayout[],
  placements: Farm3dMachinePlacement[],
  machineType?: MachineType
): Pick<Farm3dMachinePlacement, 'position' | 'rotationY' | 'rotationX'> | null {
  if (machineType) {
    const sameMachine = findFarm3dPlacement(placements, machineType, sourceSlotId);
    if (sameMachine) {
      return {
        position: [...sameMachine.position],
        rotationY: sameMachine.rotationY,
        rotationX: sameMachine.rotationX ?? 0,
      };
    }
  }

  const anyAtSlot = placements.find((item) => item.slotId === sourceSlotId);
  if (anyAtSlot) {
    return {
      position: [...anyAtSlot.position],
      rotationY: anyAtSlot.rotationY,
      rotationX: anyAtSlot.rotationX ?? 0,
    };
  }

  const slot = layoutSlots[sourceSlotId];
  if (!slot) return null;
  return {
    position: [...slot.position],
    rotationY: slot.rotationY,
    rotationX: slot.rotationX ?? 0,
  };
}

export function clonePlacementTransformFrom(
  target: Farm3dMachinePlacement,
  source: Pick<Farm3dMachinePlacement, 'position' | 'rotationY' | 'rotationX'>
): Farm3dMachinePlacement {
  return {
    ...target,
    position: [...source.position] as [number, number, number],
    rotationY: source.rotationY,
    rotationX: source.rotationX ?? 0,
  };
}

export function clonePlacementTransform(
  target: Farm3dMachinePlacement,
  sourceSlotId: number,
  layoutSlots: Farm3dSlotLayout[],
  placements: Farm3dMachinePlacement[]
): Farm3dMachinePlacement | null {
  const transform = resolveSlotTransformForClone(
    sourceSlotId,
    layoutSlots,
    placements,
    target.machineType
  );
  if (!transform) return null;
  return {
    ...target,
    position: [...transform.position],
    rotationY: transform.rotationY,
    rotationX: transform.rotationX,
  };
}
