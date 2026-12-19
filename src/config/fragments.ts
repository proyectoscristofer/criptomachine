import type { MachineType } from '../types';
import {
  MACHINE_SERIES,
  getEvolveMapForLine,
  getMachineLine,
  getMachineDisplayName,
  getEvolutionTarget,
  normalizeFusableType,
  type MachineLine,
} from './machineLines';
import type { ShopCategoryId } from './shopCatalog';
import { surpriseBoxPriceForIndustrialV1 } from './machineBalance';

export const FRAGMENTS_REQUIRED_FOR_EVOLUTION = 10;
export const FRAGMENTS_PER_BOX = 3;
/** Fragmentos al ganar una caja en la ruleta de premios */
export const FRAGMENTS_PER_LOOT_ROULETTE_BOX = 30;

/** Cantidades permitidas al comprar cajas sorpresa */
export const BOX_BULK_QUANTITIES = [1, 3, 5, 10] as const;
export type BoxBulkQuantity = (typeof BOX_BULK_QUANTITIES)[number];

/** Fragmento de evolución 1–5 dentro de cada serie */
export type FragmentStep = 1 | 2 | 3 | 4 | 5;

export type FragmentId = `${MachineLine}-evo-${FragmentStep}`;

export interface SurpriseBoxConfig {
  line: MachineLine;
  category: ShopCategoryId;
  name: string;
  tagline: string;
  price: number;
  /** Peso relativo por fragmento evo-1 … evo-5 (mayor tier = menor peso) */
  weights: [number, number, number, number, number];
}

/** Series que requieren fragmentos para fusionar (basic + industrial). */
const LINES_USING_FRAGMENT_EVOLUTION: ReadonlySet<MachineLine> = new Set([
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
]);

/** Probabilidades: evo-1 más común, evo-5 más raro */
export const SURPRISE_BOXES: SurpriseBoxConfig[] = [
  {
    line: 'spark',
    category: 'basic',
    name: 'Caja SPARK',
    tagline: 'Fragmentos entrada · 3 por caja',
    price: 1,
    weights: [40, 28, 18, 10, 4],
  },
  {
    line: 'andromeda',
    category: 'basic',
    name: 'Caja ANDROMEDA',
    tagline: 'Fragmentos Gen 1 · 3 por caja',
    price: 1.5,
    weights: [38, 28, 18, 11, 5],
  },
  {
    line: 'nebula',
    category: 'basic',
    name: 'Caja NEBULA',
    tagline: 'Fragmentos Gen 2 · 3 por caja',
    price: 2.5,
    weights: [35, 27, 20, 12, 6],
  },
  {
    line: 'titangrid',
    category: 'basic',
    name: 'Caja TITAN-GRID',
    tagline: 'Fragmentos Gen 3 · 3 por caja',
    price: 4,
    weights: [34, 26, 21, 13, 6],
  },
  {
    line: 'voidrunner',
    category: 'basic',
    name: 'Caja VOID-RUNNER',
    tagline: 'Fragmentos Gen 4 · 3 por caja',
    price: 6,
    weights: [32, 25, 22, 14, 7],
  },
  {
    line: 'genesisprime',
    category: 'basic',
    name: 'Caja GENESIS-PRIME',
    tagline: 'Fragmentos Gen 5 · 3 por caja',
    price: 9,
    weights: [30, 24, 23, 15, 8],
  },
  {
    line: 'ironfoundry',
    category: 'industrial',
    name: 'Caja IRON-FOUNDRY',
    tagline: 'Fragmentos Gen 6 · 3 por caja',
    price: surpriseBoxPriceForIndustrialV1(380),
    weights: [28, 24, 22, 16, 10],
  },
  {
    line: 'coredrill',
    category: 'industrial',
    name: 'Caja CORE-DRILL',
    tagline: 'Fragmentos Gen 7 · 3 por caja',
    price: surpriseBoxPriceForIndustrialV1(420),
    weights: [27, 24, 22, 17, 10],
  },
  {
    line: 'fluxreactor',
    category: 'industrial',
    name: 'Caja FLUX-REACTOR',
    tagline: 'Fragmentos Gen 8 · 3 por caja',
    price: surpriseBoxPriceForIndustrialV1(460),
    weights: [26, 23, 22, 18, 11],
  },
  {
    line: 'steelforge',
    category: 'industrial',
    name: 'Caja STEEL-FORGE',
    tagline: 'Fragmentos Gen 9 · 3 por caja',
    price: surpriseBoxPriceForIndustrialV1(500),
    weights: [25, 23, 21, 19, 12],
  },
  {
    line: 'gridmaster',
    category: 'industrial',
    name: 'Caja GRID-MASTER',
    tagline: 'Fragmentos Gen 10 · 3 por caja',
    price: surpriseBoxPriceForIndustrialV1(540),
    weights: [24, 22, 21, 20, 13],
  },
  {
    line: 'megahash',
    category: 'industrial',
    name: 'Caja MEGA-HASH',
    tagline: 'Fragmentos Gen 11 · 3 por caja',
    price: surpriseBoxPriceForIndustrialV1(580),
    weights: [23, 22, 20, 21, 14],
  },
];

export function getSurpriseBoxesByCategory(category: ShopCategoryId): SurpriseBoxConfig[] {
  return SURPRISE_BOXES.filter((b) => b.category === category);
}

export function getSurpriseBoxCategoryPriceRange(
  category: ShopCategoryId
): { min: number; max: number } | null {
  const prices = getSurpriseBoxesByCategory(category)
    .map((b) => b.price)
    .filter((p) => p > 0);
  if (!prices.length) return null;
  return { min: Math.min(...prices), max: Math.max(...prices) };
}

export function makeFragmentId(line: MachineLine, step: FragmentStep): FragmentId {
  return `${line}-evo-${step}`;
}

export function parseFragmentId(id: string): { line: MachineLine; step: FragmentStep } | null {
  const match = id.match(
    /^(spark|andromeda|nebula|titangrid|voidrunner|genesisprime|ironfoundry|coredrill|fluxreactor|steelforge|gridmaster|megahash)-evo-([1-5])$/
  );
  if (!match) return null;
  return {
    line: match[1] as MachineLine,
    step: Number(match[2]) as FragmentStep,
  };
}

export function seriesUsesFragments(line: MachineLine): boolean {
  return LINES_USING_FRAGMENT_EVOLUTION.has(line);
}

/** Fragmentos de evolución definidos por serie (5 pasos) */
export function getSeriesFragmentIds(line: MachineLine): FragmentId[] {
  return ([1, 2, 3, 4, 5] as FragmentStep[]).map((s) => makeFragmentId(line, s));
}

/** Paso de evolución (1–5) necesario para fusionar `fromType` */
export function getEvolutionFragmentStep(fromType: string): FragmentStep | null {
  const normalized = normalizeFusableType(fromType) ?? fromType;
  const line = getMachineLine(normalized);
  const target = getEvolutionTarget(normalized);
  if (!line || !target) return null;

  const meta = MACHINE_SERIES.find((s) => s.line === line);
  if (!meta) return null;

  const fromIdx = meta.tiers.indexOf(normalized as MachineType);
  if (fromIdx < 0) return null;

  const step = (fromIdx + 1) as FragmentStep;
  return step >= 1 && step <= 5 ? step : null;
}

export function getRequiredFragmentId(fromType: string): FragmentId | null {
  const normalized = normalizeFusableType(fromType) ?? fromType;
  const step = getEvolutionFragmentStep(normalized);
  const line = getMachineLine(normalized);
  if (!step || !line) return null;
  return makeFragmentId(line, step);
}

export function getFragmentLabel(fragmentId: FragmentId): string {
  const parsed = parseFragmentId(fragmentId);
  if (!parsed) return fragmentId;
  const meta = MACHINE_SERIES.find((s) => s.line === parsed.line);
  const theme = meta?.themes[parsed.step - 1];
  const codename = theme?.label ?? `EVO ${parsed.step}`;
  return `${meta?.label ?? parsed.line} · ${codename}`;
}

export function getEvolutionFragmentLabel(fromType: string): string {
  const fragId = getRequiredFragmentId(fromType);
  return fragId ? getFragmentLabel(fragId) : 'Fragmento';
}

/** ¿La serie usa este fragmento en alguna evolución activa? */
export function isFragmentUsedInSeries(line: MachineLine, step: FragmentStep): boolean {
  const meta = MACHINE_SERIES.find((s) => s.line === line);
  if (!meta) return false;
  const evolve = getEvolveMapForLine(line);
  return meta.tiers.some((tier, idx) => idx + 1 === step && tier in evolve);
}

export function pickWeightedFragmentStep(weights: SurpriseBoxConfig['weights']): FragmentStep {
  const total = weights.reduce((a, b) => a + b, 0);
  let roll = Math.random() * total;
  for (let i = 0; i < 5; i++) {
    roll -= weights[i];
    if (roll <= 0) return (i + 1) as FragmentStep;
  }
  return 5;
}

export interface BoxRollResult {
  fragmentId: FragmentId;
  label: string;
  step: FragmentStep;
}

export function rollSurpriseBox(line: MachineLine): BoxRollResult[] {
  const box = SURPRISE_BOXES.find((b) => b.line === line);
  if (!box) return [];

  const results: BoxRollResult[] = [];
  for (let i = 0; i < FRAGMENTS_PER_BOX; i++) {
    const step = pickWeightedFragmentStep(box.weights);
    const fragmentId = makeFragmentId(line, step);
    results.push({
      fragmentId,
      label: getFragmentLabel(fragmentId),
      step,
    });
  }
  return results;
}

export function rollLootRouletteBox(line: MachineLine): BoxRollResult[] {
  const box = SURPRISE_BOXES.find((b) => b.line === line);
  if (!box) return [];

  const results: BoxRollResult[] = [];
  for (let i = 0; i < FRAGMENTS_PER_LOOT_ROULETTE_BOX; i++) {
    const step = pickWeightedFragmentStep(box.weights);
    const fragmentId = makeFragmentId(line, step);
    results.push({
      fragmentId,
      label: getFragmentLabel(fragmentId),
      step,
    });
  }
  return results;
}

export function formatBoxRollSummary(rolls: BoxRollResult[]): string {
  const counts = new Map<string, number>();
  for (const r of rolls) {
    counts.set(r.label, (counts.get(r.label) ?? 0) + 1);
  }
  return [...counts.entries()].map(([label, n]) => `${label} ×${n}`).join(' · ');
}

export function countFragments(
  inventory: Record<string, number> | undefined,
  fragmentId: FragmentId
): number {
  return inventory?.[fragmentId] ?? 0;
}

export function canAffordEvolution(
  inventory: Record<string, number> | undefined,
  fromType: string
): boolean {
  const normalized = normalizeFusableType(fromType) ?? fromType;
  const line = getMachineLine(normalized);
  if (line && !seriesUsesFragments(line)) return true;

  const fragId = getRequiredFragmentId(fromType);
  if (!fragId) return false;
  return countFragments(inventory, fragId) >= FRAGMENTS_REQUIRED_FOR_EVOLUTION;
}

export function getEvolutionTargetName(fromType: string): string {
  const target = getEvolutionTarget(fromType);
  return target ? getMachineDisplayName(target) : '';
}
