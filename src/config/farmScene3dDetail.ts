export type Farm3dDetailLevel = 'low' | 'medium' | 'high';

export const FARM_3D_DETAIL_LEVELS: Farm3dDetailLevel[] = ['low', 'medium', 'high'];

export const FARM_3D_BASE_DETAIL_STORAGE_KEY = 'mcm-farm-3d-base-detail';
export const FARM_3D_MACHINE_DETAIL_STORAGE_KEY = 'mcm-farm-3d-machine-detail';
export const FARM_3D_DETAIL_CHANGE_EVENT = 'mcm-farm-3d-detail-change';

const DEFAULT_LEVEL: Farm3dDetailLevel = 'medium';

/** GLB pequeños/procedurales sin variantes de detalle. */
const SINGLE_VARIANT_SUFFIXES = [
  '/room-compact.glb',
  '/production-hud.glb',
  '/rack-spark.glb',
  '/rack-nebula.glb',
];

function parseLevel(raw: string | null): Farm3dDetailLevel {
  if (raw === 'low' || raw === 'high') return raw;
  return DEFAULT_LEVEL;
}

export function getFarm3dBaseDetail(): Farm3dDetailLevel {
  if (typeof localStorage === 'undefined') return DEFAULT_LEVEL;
  return parseLevel(localStorage.getItem(FARM_3D_BASE_DETAIL_STORAGE_KEY));
}

export function getFarm3dMachineDetail(): Farm3dDetailLevel {
  if (typeof localStorage === 'undefined') return DEFAULT_LEVEL;
  return parseLevel(localStorage.getItem(FARM_3D_MACHINE_DETAIL_STORAGE_KEY));
}

export function setFarm3dBaseDetail(level: Farm3dDetailLevel): void {
  if (typeof localStorage === 'undefined') return;
  if (getFarm3dBaseDetail() === level) return;
  localStorage.setItem(FARM_3D_BASE_DETAIL_STORAGE_KEY, level);
  window.dispatchEvent(new Event(FARM_3D_DETAIL_CHANGE_EVENT));
}

export function setFarm3dMachineDetail(level: Farm3dDetailLevel): void {
  if (typeof localStorage === 'undefined') return;
  if (getFarm3dMachineDetail() === level) return;
  localStorage.setItem(FARM_3D_MACHINE_DETAIL_STORAGE_KEY, level);
  window.dispatchEvent(new Event(FARM_3D_DETAIL_CHANGE_EVENT));
}

export function subscribeFarm3dDetail(onChange: () => void): () => void {
  const handler = () => onChange();
  window.addEventListener(FARM_3D_DETAIL_CHANGE_EVENT, handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener(FARM_3D_DETAIL_CHANGE_EVENT, handler);
    window.removeEventListener('storage', handler);
  };
}

export function supportsFarm3dDetailVariants(url: string): boolean {
  return !SINGLE_VARIANT_SUFFIXES.some((suffix) => url.endsWith(suffix));
}

/** base.glb + medium → base.glb; base.glb + low → base-low.glb */
export function applyFarm3dDetailToUrl(url: string, level: Farm3dDetailLevel): string {
  if (!supportsFarm3dDetailVariants(url) || level === 'medium') return url;
  const dot = url.lastIndexOf('.');
  if (dot < 0) return url;
  return `${url.slice(0, dot)}-${level}${url.slice(dot)}`;
}

export function resolveFarm3dRoomUrl(level: Farm3dDetailLevel = getFarm3dBaseDetail()): string {
  return applyFarm3dDetailToUrl('/farm/3d/base.glb', level);
}

export interface Farm3dRenderProfile {
  pixelRatioCap: number;
  antialias: boolean;
  maxAnisotropy: number;
}

const DETAIL_RANK: Record<Farm3dDetailLevel, number> = {
  low: 0,
  medium: 1,
  high: 2,
};

export function pickLowerFarm3dDetail(
  a: Farm3dDetailLevel,
  b: Farm3dDetailLevel
): Farm3dDetailLevel {
  return DETAIL_RANK[a] <= DETAIL_RANK[b] ? a : b;
}

export function resolveFarm3dRenderProfile(
  baseDetail: Farm3dDetailLevel,
  machineDetail: Farm3dDetailLevel
): Farm3dRenderProfile {
  const level = pickLowerFarm3dDetail(baseDetail, machineDetail);
  switch (level) {
    case 'low':
      return { pixelRatioCap: 1, antialias: false, maxAnisotropy: 1 };
    case 'high':
      return { pixelRatioCap: 2, antialias: true, maxAnisotropy: 8 };
    default:
      return { pixelRatioCap: 1.35, antialias: true, maxAnisotropy: 4 };
  }
}
