import { createSeriesHelpers, type SeriesHelpers } from './createMachineSeries';
import type { MachineType } from '../types';

export type IndustrialMachineLine =
  | 'ironfoundry'
  | 'coredrill'
  | 'fluxreactor'
  | 'steelforge'
  | 'gridmaster'
  | 'megahash';

export interface IndustrialSeriesEntry {
  line: IndustrialMachineLine;
  label: string;
  series: SeriesHelpers;
}

function tiers(prefix: string): readonly [`${string}-V1`, `${string}-V2`, `${string}-V3`, `${string}-V4`, `${string}-V5`] {
  return [
    `${prefix}-V1`,
    `${prefix}-V2`,
    `${prefix}-V3`,
    `${prefix}-V4`,
    `${prefix}-V5`,
  ] as const;
}

function evolveMap<T extends string>(tierList: readonly T[]): Partial<Record<T, T>> {
  const map: Partial<Record<T, T>> = {};
  for (let i = 0; i < tierList.length - 1; i++) {
    map[tierList[i]] = tierList[i + 1];
  }
  return map;
}

function codenameMap<T extends string>(
  tierList: readonly T[],
  names: readonly [string, string, string, string, string]
): Record<T, string> {
  return Object.fromEntries(tierList.map((t, i) => [t, names[i]])) as Record<T, string>;
}

function subtitleMap<T extends string>(
  tierList: readonly T[],
  subtitles: readonly [string, string, string, string, string]
): Record<T, string> {
  return Object.fromEntries(tierList.map((t, i) => [t, subtitles[i]])) as Record<T, string>;
}

const ironFoundryTiers = tiers('IronFoundry');
export const ironFoundrySeries = createSeriesHelpers({
  prefix: 'IronFoundry',
  displayPrefix: 'IRON-FOUNDRY',
  imageDir: 'iron-foundry',
  generation: 6,
  tiers: ironFoundryTiers,
  codenames: codenameMap(ironFoundryTiers, ['FURNACE', 'INGOT', 'BLAST', 'CORE', 'INFERNO']),
  subtitles: subtitleMap(ironFoundryTiers, [
    'Horno industrial · entrada serie Iron',
    'Lingote de hash fundido',
    'Soplado de núcleo térmico',
    'Corazón de fundición masiva',
    'Inferno absoluto · tier máximo',
  ]),
  evolve: evolveMap(ironFoundryTiers),
});

const coreDrillTiers = tiers('CoreDrill');
export const coreDrillSeries = createSeriesHelpers({
  prefix: 'CoreDrill',
  displayPrefix: 'CORE-DRILL',
  imageDir: 'core-drill',
  generation: 7,
  tiers: coreDrillTiers,
  codenames: codenameMap(coreDrillTiers, ['BORE', 'SHAFT', 'AUGER', 'DEPTH', 'MAGMA']),
  subtitles: subtitleMap(coreDrillTiers, [
    'Perforación base · serie Core',
    'Eje de extracción profunda',
    'Barrena de hash reforzada',
    'Profundidad sísmica activa',
    'Magma primordial · tier máximo',
  ]),
  evolve: evolveMap(coreDrillTiers),
});

const fluxReactorTiers = tiers('FluxReactor');
export const fluxReactorSeries = createSeriesHelpers({
  prefix: 'FluxReactor',
  displayPrefix: 'FLUX-REACTOR',
  imageDir: 'flux-reactor',
  generation: 8,
  tiers: fluxReactorTiers,
  codenames: codenameMap(fluxReactorTiers, ['PULSE', 'SURGE', 'FLUX', 'PLASMA', 'OVERDRIVE']),
  subtitles: subtitleMap(fluxReactorTiers, [
    'Pulso de reactor · entrada Flux',
    'Oleada de energía industrial',
    'Flujo de hash estabilizado',
    'Plasma de producción total',
    'Overdrive absoluto · tier máximo',
  ]),
  evolve: evolveMap(fluxReactorTiers),
});

const steelForgeTiers = tiers('SteelForge');
export const steelForgeSeries = createSeriesHelpers({
  prefix: 'SteelForge',
  displayPrefix: 'STEEL-FORGE',
  imageDir: 'steel-forge',
  generation: 9,
  tiers: steelForgeTiers,
  codenames: codenameMap(steelForgeTiers, ['ANVIL', 'HAMMER', 'ALLOY', 'TEMper', 'DOMINION']),
  subtitles: subtitleMap(steelForgeTiers, [
    'Yunque base · serie Steel',
    'Martillo de hash forjado',
    'Aleación de núcleo denso',
    'Temple de producción extrema',
    'Dominio del acero · tier máximo',
  ]),
  evolve: evolveMap(steelForgeTiers),
});

const gridMasterTiers = tiers('GridMaster');
export const gridMasterSeries = createSeriesHelpers({
  prefix: 'GridMaster',
  displayPrefix: 'GRID-MASTER',
  imageDir: 'grid-master',
  generation: 10,
  tiers: gridMasterTiers,
  codenames: codenameMap(gridMasterTiers, ['NODE', 'ARRAY', 'MATRIX', 'VAULT', 'OVERLORD']),
  subtitles: subtitleMap(gridMasterTiers, [
    'Nodo maestro · red industrial',
    'Array de hash sincronizado',
    'Matriz de producción masiva',
    'Bóveda energética sellada',
    'Overlord del grid · tier máximo',
  ]),
  evolve: evolveMap(gridMasterTiers),
});

const megaHashTiers = tiers('MegaHash');
export const megaHashSeries = createSeriesHelpers({
  prefix: 'MegaHash',
  displayPrefix: 'MEGA-HASH',
  imageDir: 'mega-hash',
  generation: 11,
  tiers: megaHashTiers,
  codenames: codenameMap(megaHashTiers, ['UNIT', 'CLUSTER', 'RACK', 'TITAN', 'SUPREMACY']),
  subtitles: subtitleMap(megaHashTiers, [
    'Unidad mega · elite industrial',
    'Cluster de hash paralelo',
    'Rack de producción total',
    'Titán de la red MCM',
    'Supremacía hash · tier máximo',
  ]),
  evolve: evolveMap(megaHashTiers),
});

export const INDUSTRIAL_SERIES_ENTRIES: IndustrialSeriesEntry[] = [
  { line: 'ironfoundry', label: 'IRON-FOUNDRY', series: ironFoundrySeries },
  { line: 'coredrill', label: 'CORE-DRILL', series: coreDrillSeries },
  { line: 'fluxreactor', label: 'FLUX-REACTOR', series: fluxReactorSeries },
  { line: 'steelforge', label: 'STEEL-FORGE', series: steelForgeSeries },
  { line: 'gridmaster', label: 'GRID-MASTER', series: gridMasterSeries },
  { line: 'megahash', label: 'MEGA-HASH', series: megaHashSeries },
];

export function findIndustrialSeriesEntry(type: string): IndustrialSeriesEntry | null {
  return INDUSTRIAL_SERIES_ENTRIES.find((e) => e.series.isType(type)) ?? null;
}

export function buildIndustrialFusionMap(): Record<string, MachineType> {
  const map: Record<string, MachineType> = {};
  for (const { series } of INDUSTRIAL_SERIES_ENTRIES) {
    for (const [from, to] of Object.entries(series.evolve)) {
      map[from] = to as MachineType;
    }
  }
  return map;
}

export const INDUSTRIAL_SHOP_V1_TYPES = INDUSTRIAL_SERIES_ENTRIES.map(
  (e) => e.series.tiers[0] as MachineType
);
