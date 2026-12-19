import { MACHINE_SERIES_BALANCE } from './machineBalance';
import { FUSION_BY_BASE } from './machines';

export const FRAGMENTS_REQUIRED_FOR_EVOLUTION = 10;

export type MachineLine =
  | 'spark'
  | 'andromeda'
  | 'nebula'
  | 'titangrid'
  | 'voidrunner'
  | 'genesisprime'
  | 'ironfoundry'
  | 'coredrill'
  | 'fluxreactor'
  | 'steelforge'
  | 'gridmaster'
  | 'megahash';

type FragmentStep = 1 | 2 | 3 | 4 | 5;

const SERIES_LINES: MachineLine[] = [
  'spark',
  'andromeda',
  'nebula',
  'titangrid',
  'voidrunner',
  'genesisprime',
  'ironfoundry',
  'coredrill',
  'fluxreactor',
  'steelforge',
  'gridmaster',
  'megahash',
];

const LINES_USING_FRAGMENT_EVOLUTION = new Set<MachineLine>(SERIES_LINES);

const TYPE_META: Record<string, { line: MachineLine; tierIndex: number }> = {};

for (let si = 0; si < MACHINE_SERIES_BALANCE.length; si++) {
  const series = MACHINE_SERIES_BALANCE[si];
  const line = SERIES_LINES[si];
  series.types.forEach((type, tierIndex) => {
    TYPE_META[type] = { line, tierIndex };
  });
}

if (TYPE_META['Andromeda-V0']) {
  TYPE_META['AntMiner-Alpha'] = TYPE_META['Andromeda-V0'];
  TYPE_META['Fusion-Level2-Alpha'] = TYPE_META['Andromeda-V1'];
}
if (TYPE_META['Nebula-V2']) {
  TYPE_META['WhatsMiner-Beta'] = TYPE_META['Nebula-V2'];
}

const LEGACY_NORMALIZE: Record<string, string> = {
  'AntMiner-Alpha': 'Andromeda-V0',
  'Fusion-Level2-Alpha': 'Andromeda-V1',
  'WhatsMiner-Beta': 'Nebula-V2',
};

export function normalizeFusableType(type: string): string {
  return LEGACY_NORMALIZE[type] ?? type;
}

export function seriesUsesFragments(line: MachineLine): boolean {
  return LINES_USING_FRAGMENT_EVOLUTION.has(line);
}

export function getRequiredFragmentId(fromType: string): string | null {
  const normalized = normalizeFusableType(fromType);
  if (!FUSION_BY_BASE[normalized]) return null;

  const meta = TYPE_META[normalized];
  if (!meta || !seriesUsesFragments(meta.line)) return null;

  const step = (meta.tierIndex + 1) as FragmentStep;
  if (step < 1 || step > 5) return null;
  return `${meta.line}-evo-${step}`;
}
