import type { MachineType } from '../types';

/** Sprites NEBULA SERIES — Generación 2 (V1 base en tienda, sin V0) */
export const NEBULA_IMAGES: Record<string, string> = {
  'Nebula-V1': '/machines/nebula/v1.png',
  'Nebula-V2': '/machines/nebula/v2.png',
  'Nebula-V3': '/machines/nebula/v3.png',
  'Nebula-V4': '/machines/nebula/v4.png',
  'Nebula-V5': '/machines/nebula/v5.png',
  'Nebula-V5-Legendary': '/machines/nebula/v5-legendary.png',
};

/** Sprites sucios (≤2 días hasta mantenimiento) */
export const NEBULA_DIRTY_IMAGES: Record<string, string> = {
  'Nebula-V1': '/machines/nebula/dirty/v1.png',
  'Nebula-V2': '/machines/nebula/dirty/v2.png',
  'Nebula-V3': '/machines/nebula/dirty/v3.png',
  'Nebula-V4': '/machines/nebula/dirty/v4.png',
  'Nebula-V5': '/machines/nebula/dirty/v5.png',
  'Nebula-V5-Legendary': '/machines/nebula/dirty/v5.png',
};

export const NEBULA_TIERS = [
  'Nebula-V1',
  'Nebula-V2',
  'Nebula-V3',
  'Nebula-V4',
  'Nebula-V5',
] as const;

export type NebulaTier = (typeof NEBULA_TIERS)[number];

/** Nombre propio por evolución (no solo V1, V2…) */
export const NEBULA_CODENAMES: Record<NebulaTier, string> = {
  'Nebula-V1': 'AURORA',
  'Nebula-V2': 'PULSAR',
  'Nebula-V3': 'QUASAR',
  'Nebula-V4': 'HORIZON',
  'Nebula-V5': 'SUPERNOVA',
};

export const NEBULA_CODENAME_SUBTITLES: Record<NebulaTier, string> = {
  'Nebula-V1': 'Primer despertar cósmico · Gen 2',
  'Nebula-V2': 'Latido estelar duplicado',
  'Nebula-V3': 'Núcleo de galaxia activo',
  'Nebula-V4': 'Umbral del agujero negro',
  'Nebula-V5': 'Máxima evolución · explosión final',
};

/** Fusión: 2× mismo tier → siguiente evolución */
export const NEBULA_EVOLVE: Partial<Record<NebulaTier, NebulaTier>> = {
  'Nebula-V1': 'Nebula-V2',
  'Nebula-V2': 'Nebula-V3',
  'Nebula-V3': 'Nebula-V4',
  'Nebula-V4': 'Nebula-V5',
};

/** Tipos legacy Gen 1 Pro → sprites NEBULA */
export const LEGACY_TO_NEBULA: Record<string, NebulaTier> = {
  'WhatsMiner-Beta': 'Nebula-V1',
  'Fusion-Level2-Beta': 'Nebula-V2',
};

export function isNebulaType(type: string): type is NebulaTier {
  return type.startsWith('Nebula-');
}

export function getNebulaTierKey(type: string): NebulaTier | null {
  const normalized = (LEGACY_TO_NEBULA[type] ?? type) as NebulaTier;
  return NEBULA_TIERS.includes(normalized) ? normalized : null;
}

export function getNebulaCodename(type: string): string {
  const key = getNebulaTierKey(type);
  return key ? NEBULA_CODENAMES[key] : 'NEBULA';
}

export function getNebulaImage(type: string, dirty = false): string | null {
  const map = dirty ? NEBULA_DIRTY_IMAGES : NEBULA_IMAGES;
  if (map[type]) return map[type];
  const legacy = LEGACY_TO_NEBULA[type];
  return legacy ? map[legacy] ?? null : null;
}

export function getNebulaTierIndex(type: string): number {
  const key = getNebulaTierKey(type);
  return key ? NEBULA_TIERS.indexOf(key) : 0;
}

export function canEvolveNebula(type: string): boolean {
  const normalized = (LEGACY_TO_NEBULA[type] ?? type) as NebulaTier;
  return normalized in NEBULA_EVOLVE;
}

export function getNebulaEvolutionTarget(type: string): MachineType | null {
  const normalized = (LEGACY_TO_NEBULA[type] ?? type) as NebulaTier;
  return (NEBULA_EVOLVE[normalized] as MachineType) ?? null;
}

export function normalizeNebulaFusableType(type: string): NebulaTier | null {
  if (isNebulaType(type) && type in NEBULA_EVOLVE) return type as NebulaTier;
  if (type === 'WhatsMiner-Beta') return 'Nebula-V1';
  return null;
}

export function getNebulaDisplayName(type: string): string {
  const key = getNebulaTierKey(type);
  if (key) return `NEBULA ${NEBULA_CODENAMES[key]}`;
  return type.replace(/-/g, ' ');
}

export function getNebulaShortLabel(type: string): string {
  const key = getNebulaTierKey(type);
  if (!key) return 'NEBULA';
  const v = key.replace('Nebula-', '');
  return `${NEBULA_CODENAMES[key]} · ${v}`;
}
