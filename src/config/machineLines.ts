import type { ASIC, MachineType } from '../types';
import { shouldShowDirtyMachine } from '../utils/machineAppearance';
import {
  ANDROMEDA_EVOLVE,
  ANDROMEDA_TIERS,
  getAndromedaImage,
  getAndromedaTierIndex,
  getMachineDisplayName as getAndromedaDisplayName,
  isAndromedaType,
  canEvolveAndromeda,
  getEvolutionTarget as getAndromedaEvolutionTarget,
  normalizeFusableType as normalizeAndromedaFusableType,
  LEGACY_TO_ANDROMEDA,
} from './andromeda';
import {
  NEBULA_EVOLVE,
  NEBULA_TIERS,
  getNebulaImage,
  getNebulaTierIndex,
  getNebulaDisplayName,
  isNebulaType,
  canEvolveNebula,
  getNebulaEvolutionTarget,
  normalizeNebulaFusableType,
  LEGACY_TO_NEBULA,
} from './nebula';
import {
  titanGridSeries,
  TITAN_GRID_TIERS,
  TITAN_GRID_EVOLVE,
  LEGACY_TO_TITAN_GRID,
} from './titanGrid';
import {
  voidRunnerSeries,
  VOID_RUNNER_TIERS,
  VOID_RUNNER_EVOLVE,
  LEGACY_TO_VOID_RUNNER,
} from './voidRunner';
import {
  genesisPrimeSeries,
  GENESIS_PRIME_TIERS,
  GENESIS_PRIME_EVOLVE,
  LEGACY_TO_GENESIS_PRIME,
} from './genesisPrime';
import {
  SPARK_EVOLVE,
  SPARK_TIERS,
  canEvolveSpark,
  getSparkDisplayName,
  getSparkEvolutionTarget,
  getSparkImage,
  getSparkTierIndex,
  isSparkType,
  normalizeSparkFusableType,
} from './spark';
import {
  INDUSTRIAL_SERIES_ENTRIES,
  findIndustrialSeriesEntry,
  type IndustrialMachineLine,
} from './industrialMachines';
import type { MachineCardTheme } from './machineCardThemes';
import {
  MACHINE_CARD_THEMES,
  NEBULA_CARD_THEMES,
  TITAN_GRID_CARD_THEMES,
  VOID_RUNNER_CARD_THEMES,
  GENESIS_PRIME_CARD_THEMES,
  SPARK_CARD_THEMES,
  IRON_FOUNDRY_CARD_THEMES,
  CORE_DRILL_CARD_THEMES,
  FLUX_REACTOR_CARD_THEMES,
  STEEL_FORGE_CARD_THEMES,
  GRID_MASTER_CARD_THEMES,
  MEGA_HASH_CARD_THEMES,
} from './machineCardThemes';

const INDUSTRIAL_LINE_THEMES: Record<IndustrialMachineLine, MachineCardTheme[]> = {
  ironfoundry: IRON_FOUNDRY_CARD_THEMES,
  coredrill: CORE_DRILL_CARD_THEMES,
  fluxreactor: FLUX_REACTOR_CARD_THEMES,
  steelforge: STEEL_FORGE_CARD_THEMES,
  gridmaster: GRID_MASTER_CARD_THEMES,
  megahash: MEGA_HASH_CARD_THEMES,
};

export type MachineLine =
  | 'spark'
  | 'andromeda'
  | 'nebula'
  | 'titangrid'
  | 'voidrunner'
  | 'genesisprime'
  | IndustrialMachineLine;

export interface MachineSeriesMeta {
  line: MachineLine;
  label: string;
  generation: number;
  tiers: readonly MachineType[];
  legacy: Record<string, string>;
  evolve: Partial<Record<string, MachineType>>;
  themes: MachineCardTheme[];
  fusionSubtitle: string;
}

export const MACHINE_SERIES: MachineSeriesMeta[] = [
  {
    line: 'spark',
    label: 'SPARK',
    generation: 0,
    tiers: SPARK_TIERS,
    legacy: {},
    evolve: SPARK_EVOLVE,
    themes: SPARK_CARD_THEMES,
    fusionSubtitle: 'Entrada · V1 → V5 · +5 % producción vs 2× tier anterior',
  },
  {
    line: 'andromeda',
    label: 'ANDROMEDA',
    generation: 1,
    tiers: ANDROMEDA_TIERS,
    legacy: LEGACY_TO_ANDROMEDA,
    evolve: ANDROMEDA_EVOLVE,
    themes: MACHINE_CARD_THEMES,
    fusionSubtitle: 'Gen 1 · V0 → V5 · +5 % producción vs 2× tier anterior',
  },
  {
    line: 'nebula',
    label: 'NEBULA SERIES',
    generation: 2,
    tiers: NEBULA_TIERS,
    legacy: LEGACY_TO_NEBULA,
    evolve: NEBULA_EVOLVE,
    themes: NEBULA_CARD_THEMES,
    fusionSubtitle: 'Gen 2 · V1 → V5 · +5 % producción vs 2× tier anterior',
  },
  {
    line: 'titangrid',
    label: 'TITAN-GRID',
    generation: 3,
    tiers: TITAN_GRID_TIERS,
    legacy: LEGACY_TO_TITAN_GRID as Record<string, string>,
    evolve: TITAN_GRID_EVOLVE,
    themes: TITAN_GRID_CARD_THEMES,
    fusionSubtitle: 'Gen 3 · V1 → V5 · +5 % producción vs 2× tier anterior',
  },
  {
    line: 'voidrunner',
    label: 'VOID-RUNNER',
    generation: 4,
    tiers: VOID_RUNNER_TIERS,
    legacy: LEGACY_TO_VOID_RUNNER as Record<string, string>,
    evolve: VOID_RUNNER_EVOLVE,
    themes: VOID_RUNNER_CARD_THEMES,
    fusionSubtitle: 'Gen 4 · V1 → V5 · +5 % producción vs 2× tier anterior',
  },
  {
    line: 'genesisprime',
    label: 'GENESIS-PRIME',
    generation: 5,
    tiers: GENESIS_PRIME_TIERS,
    legacy: LEGACY_TO_GENESIS_PRIME as Record<string, string>,
    evolve: GENESIS_PRIME_EVOLVE,
    themes: GENESIS_PRIME_CARD_THEMES,
    fusionSubtitle: 'Gen 5 · V1 → V5 · +5 % producción vs 2× tier anterior',
  },
  ...INDUSTRIAL_SERIES_ENTRIES.map((entry) => ({
    line: entry.line,
    label: entry.label,
    generation: entry.series.generation,
    tiers: entry.series.tiers as readonly MachineType[],
    legacy: (entry.series.legacy ?? {}) as Record<string, string>,
    evolve: entry.series.evolve as Partial<Record<string, MachineType>>,
    themes: INDUSTRIAL_LINE_THEMES[entry.line],
    fusionSubtitle: `Industrial · Gen ${entry.series.generation} · V1 → V5 · +5 % producción vs 2× tier anterior`,
  })),
];

const LEGACY_LINE: Record<string, MachineLine> = {
  'AntMiner-Alpha': 'andromeda',
  'Fusion-Level2-Alpha': 'andromeda',
  'WhatsMiner-Beta': 'nebula',
  'Fusion-Level2-Beta': 'nebula',
};

export function getMachineLine(type: string): MachineLine | null {
  if (LEGACY_LINE[type]) return LEGACY_LINE[type];
  if (isSparkType(type)) return 'spark';
  if (isAndromedaType(type)) return 'andromeda';
  if (isNebulaType(type)) return 'nebula';
  if (titanGridSeries.isType(type)) return 'titangrid';
  if (voidRunnerSeries.isType(type)) return 'voidrunner';
  if (genesisPrimeSeries.isType(type)) return 'genesisprime';
  const industrial = findIndustrialSeriesEntry(type);
  if (industrial) return industrial.line;
  return null;
}

export function getSeriesMeta(line: MachineLine): MachineSeriesMeta {
  return MACHINE_SERIES.find((s) => s.line === line)!;
}

export function getSeriesMetaForType(type: string): MachineSeriesMeta | null {
  const line = getMachineLine(type);
  return line ? getSeriesMeta(line) : null;
}

export function getEvolutionChainForType(type: MachineType): MachineType[] {
  const meta = getSeriesMetaForType(type);
  return meta ? [...meta.tiers] : [type];
}

export const LINES_WITH_DIRTY_SPRITES: ReadonlySet<MachineLine> = new Set([
  'spark',
  'andromeda',
  'nebula',
  'titangrid',
  'voidrunner',
  'genesisprime',
  ...INDUSTRIAL_SERIES_ENTRIES.map((e) => e.line),
]);

export function getMachineImage(type: string, options?: { dirty?: boolean }): string | null {
  const line = getMachineLine(type);
  const dirty =
    (options?.dirty ?? false) && line != null && LINES_WITH_DIRTY_SPRITES.has(line);
  return (
    getSparkImage(type, dirty) ??
    getAndromedaImage(type, dirty) ??
    getNebulaImage(type, dirty) ??
    titanGridSeries.getImage(type, dirty) ??
    voidRunnerSeries.getImage(type, dirty) ??
    genesisPrimeSeries.getImage(type, dirty) ??
    findIndustrialSeriesEntry(type)?.series.getImage(type, dirty) ??
    null
  );
}

export function machineLineHasDirtySprites(type: string): boolean {
  const line = getMachineLine(type);
  return line != null && LINES_WITH_DIRTY_SPRITES.has(line);
}

/** Sprite según desgaste: sprite sucio si faltan ≤2 días hasta mantenimiento */
export function getMachineImageForAsic(
  asic: Pick<ASIC, 'type' | 'durability' | 'status'>
): string | null {
  return getMachineImage(asic.type, { dirty: shouldShowDirtyMachine(asic) });
}

/** Serie + evolución para marketplace (no usa etiquetas de tema visual tipo SPARK/PULSE) */
export function getMachineMarketplaceSubtitle(type: string): string {
  const meta = getSeriesMetaForType(type);
  const line = getMachineLine(type);
  if (!meta || !line) return '';

  const tierIdx = getMachineTierIndex(type);
  if (line === 'spark') {
    return `${meta.label} · ${getSparkDisplayName(type).replace(/^SPARK\s+/, '')}`;
  }
  if (line === 'andromeda') {
    return `${meta.label} · V${tierIdx}`;
  }
  if (line === 'nebula') {
    return `${meta.label} · ${getNebulaDisplayName(type).replace(/^NEBULA\s+/, '')}`;
  }
  if (titanGridSeries.isType(type)) {
    return titanGridSeries.getDisplayName(type).replace(/^TITAN-GRID\s+/, `${meta.label} · `);
  }
  if (voidRunnerSeries.isType(type)) {
    return voidRunnerSeries.getDisplayName(type).replace(/^VOID-RUNNER\s+/, `${meta.label} · `);
  }
  if (genesisPrimeSeries.isType(type)) {
    return genesisPrimeSeries.getDisplayName(type).replace(/^GENESIS-PRIME\s+/, `${meta.label} · `);
  }
  const industrial = findIndustrialSeriesEntry(type);
  if (industrial) {
    return industrial.series
      .getDisplayName(type)
      .replace(new RegExp(`^${industrial.series.displayPrefix}\\s+`), `${meta.label} · `);
  }
  return `${meta.label} · Tier ${tierIdx + 1}`;
}

export function getMachineDisplayName(type: string): string {
  if (isSparkType(type)) return getSparkDisplayName(type);
  if (isNebulaType(type) || type === 'WhatsMiner-Beta' || type === 'Fusion-Level2-Beta') {
    return getNebulaDisplayName(type);
  }
  if (titanGridSeries.isType(type)) return titanGridSeries.getDisplayName(type);
  if (voidRunnerSeries.isType(type)) return voidRunnerSeries.getDisplayName(type);
  if (genesisPrimeSeries.isType(type)) return genesisPrimeSeries.getDisplayName(type);
  const industrial = findIndustrialSeriesEntry(type);
  if (industrial) return industrial.series.getDisplayName(type);
  return getAndromedaDisplayName(type);
}

export function getMachineTierIndex(type: string): number {
  const line = getMachineLine(type);
  if (line === 'spark') return getSparkTierIndex(type);
  if (line === 'nebula') return getNebulaTierIndex(type);
  if (line === 'titangrid') return titanGridSeries.getTierIndex(type);
  if (line === 'voidrunner') return voidRunnerSeries.getTierIndex(type);
  if (line === 'genesisprime') return genesisPrimeSeries.getTierIndex(type);
  const industrial = findIndustrialSeriesEntry(type);
  if (industrial) return industrial.series.getTierIndex(type);
  return getAndromedaTierIndex(type);
}

export function canEvolveMachine(type: string): boolean {
  const line = getMachineLine(type);
  if (line === 'spark') return canEvolveSpark(type);
  if (line === 'nebula') return canEvolveNebula(type);
  if (line === 'titangrid') return titanGridSeries.canEvolve(type);
  if (line === 'voidrunner') return voidRunnerSeries.canEvolve(type);
  if (line === 'genesisprime') return genesisPrimeSeries.canEvolve(type);
  const industrial = findIndustrialSeriesEntry(type);
  if (industrial) return industrial.series.canEvolve(type);
  if (line === 'andromeda') return canEvolveAndromeda(type);
  return false;
}

export function getEvolutionTarget(type: string): MachineType | null {
  const line = getMachineLine(type);
  if (line === 'spark') return getSparkEvolutionTarget(type);
  if (line === 'nebula') return getNebulaEvolutionTarget(type);
  if (line === 'titangrid') return titanGridSeries.getEvolutionTarget(type);
  if (line === 'voidrunner') return voidRunnerSeries.getEvolutionTarget(type);
  if (line === 'genesisprime') return genesisPrimeSeries.getEvolutionTarget(type);
  const industrial = findIndustrialSeriesEntry(type);
  if (industrial) return industrial.series.getEvolutionTarget(type);
  if (line === 'andromeda') return getAndromedaEvolutionTarget(type);
  return null;
}

export function normalizeFusableType(type: string): MachineType | null {
  return (
    normalizeSparkFusableType(type) ??
    normalizeAndromedaFusableType(type) ??
    normalizeNebulaFusableType(type) ??
    titanGridSeries.normalizeFusable(type) ??
    voidRunnerSeries.normalizeFusable(type) ??
    genesisPrimeSeries.normalizeFusable(type) ??
    findIndustrialSeriesEntry(type)?.series.normalizeFusable(type) as MachineType | null ??
    null
  );
}

export function getLegacyMapForLine(line: MachineLine): Record<string, string> {
  return getSeriesMeta(line).legacy;
}

export function getEvolveMapForLine(line: MachineLine): Partial<Record<string, MachineType>> {
  return getSeriesMeta(line).evolve;
}

export function getThemesForLine(line: MachineLine): MachineCardTheme[] {
  return getSeriesMeta(line).themes;
}
