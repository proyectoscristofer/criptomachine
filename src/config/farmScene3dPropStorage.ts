export const FARM_3D_PRODUCTION_HUD_ID = 'production-hud' as const;

export type Farm3dPropId = typeof FARM_3D_PRODUCTION_HUD_ID;

export type ProductionHudDisplayStyle = 'inline' | 'terminal' | 'minimal' | 'stacked' | 'neon';

export const PRODUCTION_HUD_DISPLAY_STYLES: ProductionHudDisplayStyle[] = [
  'inline',
  'terminal',
  'minimal',
  'stacked',
  'neon',
];

export interface Farm3dPropPlacement {
  propId: Farm3dPropId;
  position: [number, number, number];
  rotationY: number;
  /** Multiplicador de tamaño del panel 3D sobre la escala base de la sala (1 = normal). */
  scale: number;
  /** Multiplicador del texto y contenido en la pantalla (1 = normal). */
  infoScale: number;
  /** Estilo visual de la información mostrada en la pantalla. */
  displayStyle: ProductionHudDisplayStyle;
}

export const DEFAULT_FARM_3D_PROP_SCALE = 1;
export const DEFAULT_FARM_3D_PROP_INFO_SCALE = 1;
export const DEFAULT_FARM_3D_PROP_DISPLAY_STYLE: ProductionHudDisplayStyle = 'inline';

const STORAGE_KEY = 'mcm-farm-3d-production-hud-v1';

function parseDisplayStyle(raw: unknown): ProductionHudDisplayStyle {
  if (typeof raw === 'string' && PRODUCTION_HUD_DISPLAY_STYLES.includes(raw as ProductionHudDisplayStyle)) {
    return raw as ProductionHudDisplayStyle;
  }
  return DEFAULT_FARM_3D_PROP_DISPLAY_STYLE;
}

function parsePlacement(raw: unknown): Farm3dPropPlacement | null {
  if (!raw || typeof raw !== 'object') return null;
  const item = raw as Partial<Farm3dPropPlacement>;
  if (item.propId !== FARM_3D_PRODUCTION_HUD_ID) return null;
  if (!Array.isArray(item.position) || item.position.length !== 3) return null;
  if (typeof item.rotationY !== 'number' || !Number.isFinite(item.rotationY)) return null;
  const position = item.position.map((v) => Number(v)) as [number, number, number];
  if (position.some((v) => !Number.isFinite(v))) return null;
  const scale =
    typeof item.scale === 'number' && Number.isFinite(item.scale) && item.scale > 0
      ? item.scale
      : DEFAULT_FARM_3D_PROP_SCALE;
  const infoScale =
    typeof item.infoScale === 'number' && Number.isFinite(item.infoScale) && item.infoScale > 0
      ? item.infoScale
      : DEFAULT_FARM_3D_PROP_INFO_SCALE;
  return {
    propId: FARM_3D_PRODUCTION_HUD_ID,
    position,
    rotationY: item.rotationY,
    scale,
    infoScale,
    displayStyle: parseDisplayStyle(item.displayStyle),
  };
}

export function loadFarm3dProductionHudPlacement(): Farm3dPropPlacement | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return parsePlacement(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function saveFarm3dProductionHudPlacement(placement: Farm3dPropPlacement): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(placement));
}

export function clearFarm3dProductionHudPlacement(): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.removeItem(STORAGE_KEY);
}

export function mergeProductionHudPlacement(
  saved: Farm3dPropPlacement | null,
  draft: Farm3dPropPlacement | null
): Farm3dPropPlacement | null {
  return draft ?? saved;
}
