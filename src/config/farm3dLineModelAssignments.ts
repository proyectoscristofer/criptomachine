import type { MachineLine } from './machineLines';

export const FARM_3D_LINE_ASSIGNMENTS_STORAGE_KEY = 'mcm-farm-3d-line-assignments-v1';
export const FARM_3D_LINE_ASSIGNMENTS_CHANGE_EVENT = 'mcm-farm-3d-line-assignments-change';

export type Farm3dLineAssignments = Partial<Record<MachineLine, string>>;

function emitChange(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event(FARM_3D_LINE_ASSIGNMENTS_CHANGE_EVENT));
}

export function getFarm3dLineAssignments(): Farm3dLineAssignments {
  if (typeof localStorage === 'undefined') return {};
  try {
    const raw = localStorage.getItem(FARM_3D_LINE_ASSIGNMENTS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Farm3dLineAssignments;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function getFarm3dLineAssignment(line: MachineLine): string | null {
  return getFarm3dLineAssignments()[line] ?? null;
}

export function setFarm3dLineAssignment(line: MachineLine, modelId: string | null): void {
  if (typeof localStorage === 'undefined') return;
  const next = { ...getFarm3dLineAssignments() };
  if (modelId) next[line] = modelId;
  else delete next[line];
  localStorage.setItem(FARM_3D_LINE_ASSIGNMENTS_STORAGE_KEY, JSON.stringify(next));
  emitChange();
}

export function subscribeFarm3dLineAssignments(onChange: () => void): () => void {
  const handler = () => onChange();
  window.addEventListener(FARM_3D_LINE_ASSIGNMENTS_CHANGE_EVENT, handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener(FARM_3D_LINE_ASSIGNMENTS_CHANGE_EVENT, handler);
    window.removeEventListener('storage', handler);
  };
}
