import type { MachineType } from '../types';

export const FARM_3D_MACHINE_ASSIGNMENTS_STORAGE_KEY = 'mcm-farm-3d-machine-assignments-v1';
export const FARM_3D_MACHINE_ASSIGNMENTS_CHANGE_EVENT = 'mcm-farm-3d-machine-assignments-change';

export type Farm3dMachineAssignments = Partial<Record<MachineType, string>>;

function emitChange(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event(FARM_3D_MACHINE_ASSIGNMENTS_CHANGE_EVENT));
}

export function getFarm3dMachineAssignments(): Farm3dMachineAssignments {
  if (typeof localStorage === 'undefined') return {};
  try {
    const raw = localStorage.getItem(FARM_3D_MACHINE_ASSIGNMENTS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Farm3dMachineAssignments;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function getFarm3dMachineAssignment(machineType: MachineType): string | null {
  return getFarm3dMachineAssignments()[machineType] ?? null;
}

export function setFarm3dMachineAssignment(
  machineType: MachineType,
  modelId: string | null
): void {
  if (typeof localStorage === 'undefined') return;
  const next = { ...getFarm3dMachineAssignments() };
  if (modelId) next[machineType] = modelId;
  else delete next[machineType];
  localStorage.setItem(FARM_3D_MACHINE_ASSIGNMENTS_STORAGE_KEY, JSON.stringify(next));
  emitChange();
}

export function subscribeFarm3dMachineAssignments(onChange: () => void): () => void {
  const handler = () => onChange();
  window.addEventListener(FARM_3D_MACHINE_ASSIGNMENTS_CHANGE_EVENT, handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener(FARM_3D_MACHINE_ASSIGNMENTS_CHANGE_EVENT, handler);
    window.removeEventListener('storage', handler);
  };
}
