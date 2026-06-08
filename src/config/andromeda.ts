import type { MachineType } from '../types';

/** Rutas públicas de sprites ANDROMEDA (V0 = base, V5 = máxima evolución) */
export const ANDROMEDA_IMAGES: Record<string, string> = {
  'Andromeda-V0': '/machines/andromeda/v0.png',
  'Andromeda-V1': '/machines/andromeda/v1.png',
  'Andromeda-V2': '/machines/andromeda/v2.png',
  'Andromeda-V3': '/machines/andromeda/v3.png',
  'Andromeda-V4': '/machines/andromeda/v4.png',
  'Andromeda-V5': '/machines/andromeda/v5.png',
};

/** Sprites sucios (≤2 días hasta mantenimiento) */
export const ANDROMEDA_DIRTY_IMAGES: Record<string, string> = {
  'Andromeda-V0': '/machines/andromeda/dirty/v0.png',
  'Andromeda-V1': '/machines/andromeda/dirty/v1.png',
  'Andromeda-V2': '/machines/andromeda/dirty/v2.png',
  'Andromeda-V3': '/machines/andromeda/dirty/v3.png',
  'Andromeda-V4': '/machines/andromeda/dirty/v4.png',
  'Andromeda-V5': '/machines/andromeda/dirty/v5.png',
};

export const ANDROMEDA_TIERS = [
  'Andromeda-V0',
  'Andromeda-V1',
  'Andromeda-V2',
  'Andromeda-V3',
  'Andromeda-V4',
  'Andromeda-V5',
] as const;

export type AndromedaTier = (typeof ANDROMEDA_TIERS)[number];

/** Fusión: 2× mismo tier → siguiente evolución */
export const ANDROMEDA_EVOLVE: Partial<Record<AndromedaTier, AndromedaTier>> = {
  'Andromeda-V0': 'Andromeda-V1',
  'Andromeda-V1': 'Andromeda-V2',
  'Andromeda-V2': 'Andromeda-V3',
  'Andromeda-V3': 'Andromeda-V4',
  'Andromeda-V4': 'Andromeda-V5',
};

/** Tipos legacy → sprite ANDROMEDA (partidas antiguas) */
export const LEGACY_TO_ANDROMEDA: Record<string, AndromedaTier> = {
  'AntMiner-Alpha': 'Andromeda-V0',
  'Fusion-Level2-Alpha': 'Andromeda-V1',
};

export function isAndromedaType(type: string): type is AndromedaTier {
  return type.startsWith('Andromeda-');
}

export function getAndromedaImage(type: string, dirty = false): string | null {
  const map = dirty ? ANDROMEDA_DIRTY_IMAGES : ANDROMEDA_IMAGES;
  if (map[type]) return map[type];
  const legacy = LEGACY_TO_ANDROMEDA[type];
  return legacy ? map[legacy] ?? null : null;
}

export function getMachineDisplayName(type: string): string {
  if (type.startsWith('Andromeda-')) {
    const v = type.replace('Andromeda-', '');
    return `ANDROMEDA ${v}`;
  }
  if (type === 'AntMiner-Alpha') return 'ANDROMEDA V0';
  if (type === 'Fusion-Level2-Alpha') return 'ANDROMEDA V1';
  return type.replace(/-/g, ' ');
}

export function getAndromedaTierIndex(type: string): number {
  const normalized = LEGACY_TO_ANDROMEDA[type] ?? type;
  const idx = ANDROMEDA_TIERS.indexOf(normalized as AndromedaTier);
  return idx >= 0 ? idx : 0;
}

export function canEvolveAndromeda(type: string): boolean {
  const normalized = (LEGACY_TO_ANDROMEDA[type] ?? type) as AndromedaTier;
  return normalized in ANDROMEDA_EVOLVE;
}

export function getEvolutionTarget(type: string): MachineType | null {
  const normalized = (LEGACY_TO_ANDROMEDA[type] ?? type) as AndromedaTier;
  return (ANDROMEDA_EVOLVE[normalized] as MachineType) ?? null;
}

export function normalizeFusableType(type: string): AndromedaTier | null {
  if (isAndromedaType(type) && type in ANDROMEDA_EVOLVE) return type;
  if (type === 'AntMiner-Alpha') return 'Andromeda-V0';
  return null;
}
