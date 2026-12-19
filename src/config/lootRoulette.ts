import type { FragmentId, FragmentStep } from './fragments';
import type { MachineLine } from './machineLines';
import { MACHINE_CONFIGS } from './machines';
import type { MachineType } from '../types';

/** Al alcanzar el 90 % del precio de la máquina de referencia, sube la probabilidad de máquina */
export const LOOT_ROULETTE_PITY_SPEND_RATE = 0.9;

export type LootRewardKind = 'fragment' | 'box' | 'machine';

export interface LootRouletteRewardDef {
  id: string;
  kind: LootRewardKind;
  label: string;
  tier: FragmentStep;
  /** Peso relativo; el pool suma 1000 → weight/10 ≈ % de salida */
  weight: number;
  line: MachineLine;
  fragmentId?: FragmentId;
  boxLine?: MachineLine;
  machineType?: MachineType;
}

export interface LootRouletteTier {
  id: 'standard';
  price: number;
  nameKey: string;
  taglineKey: string;
  accent: 'cyan' | 'amber';
  pool: LootRouletteRewardDef[];
}

/**
 * Pool estándar (pesos suman 1000):
 * · Fragmentos ~67 %
 * · Cajas ~31 %
 * · Máquinas ~2 % base (Spark 1 % · Andromeda 0,7 % · Nebula 0,3 %)
 * · Pity: tras gastar 90 % del precio de la máquina más barata del pool sube la probabilidad;
 *   al 100 % garantiza máquina. El contador se reinicia al ganar una.
 *
 * Precio 4 MCM por giro.
 */
const STANDARD_POOL: LootRouletteRewardDef[] = [
  { id: 'frag-spark-1', kind: 'fragment', label: 'SPARK · EVO 1', tier: 1, weight: 155, line: 'spark', fragmentId: 'spark-evo-1' },
  { id: 'frag-andromeda-1', kind: 'fragment', label: 'ANDROMEDA · EVO 1', tier: 1, weight: 135, line: 'andromeda', fragmentId: 'andromeda-evo-1' },
  { id: 'frag-nebula-1', kind: 'fragment', label: 'NEBULA · EVO 1', tier: 1, weight: 90, line: 'nebula', fragmentId: 'nebula-evo-1' },
  { id: 'frag-spark-2', kind: 'fragment', label: 'SPARK · EVO 2', tier: 2, weight: 70, line: 'spark', fragmentId: 'spark-evo-2' },
  { id: 'frag-andromeda-2', kind: 'fragment', label: 'ANDROMEDA · EVO 2', tier: 2, weight: 60, line: 'andromeda', fragmentId: 'andromeda-evo-2' },
  { id: 'frag-titangrid-1', kind: 'fragment', label: 'TITAN-GRID · EVO 1', tier: 1, weight: 60, line: 'titangrid', fragmentId: 'titangrid-evo-1' },
  { id: 'frag-nebula-2', kind: 'fragment', label: 'NEBULA · EVO 2', tier: 2, weight: 50, line: 'nebula', fragmentId: 'nebula-evo-2' },
  { id: 'frag-andromeda-3', kind: 'fragment', label: 'ANDROMEDA · EVO 3', tier: 3, weight: 30, line: 'andromeda', fragmentId: 'andromeda-evo-3' },
  { id: 'frag-andromeda-4', kind: 'fragment', label: 'ANDROMEDA · EVO 4', tier: 4, weight: 20, line: 'andromeda', fragmentId: 'andromeda-evo-4' },
  { id: 'box-spark', kind: 'box', label: 'Caja SPARK', tier: 3, weight: 110, line: 'spark', boxLine: 'spark' },
  { id: 'box-andromeda', kind: 'box', label: 'Caja ANDROMEDA', tier: 3, weight: 90, line: 'andromeda', boxLine: 'andromeda' },
  { id: 'box-nebula', kind: 'box', label: 'Caja NEBULA', tier: 4, weight: 65, line: 'nebula', boxLine: 'nebula' },
  { id: 'box-titangrid', kind: 'box', label: 'Caja TITAN-GRID', tier: 4, weight: 45, line: 'titangrid', boxLine: 'titangrid' },
  { id: 'machine-spark-v1', kind: 'machine', label: 'Spark-V1', tier: 5, weight: 10, line: 'spark', machineType: 'Spark-V1' },
  { id: 'machine-andromeda-v0', kind: 'machine', label: 'Andromeda-V0', tier: 5, weight: 7, line: 'andromeda', machineType: 'Andromeda-V0' },
  { id: 'machine-nebula-v1', kind: 'machine', label: 'Nebula-V1', tier: 5, weight: 3, line: 'nebula', machineType: 'Nebula-V1' },
];

export const LOOT_ROULETTE_TIERS: LootRouletteTier[] = [
  {
    id: 'standard',
    price: 4,
    nameKey: 'shop.lootRoulette.standard.name',
    taglineKey: 'shop.lootRoulette.standard.tagline',
    accent: 'amber',
    pool: STANDARD_POOL,
  },
];

export function getLootRouletteTier(id: string): LootRouletteTier | undefined {
  return LOOT_ROULETTE_TIERS.find((t) => t.id === id);
}

export function tierHasMachineRewards(tier: LootRouletteTier): boolean {
  return tier.pool.some((e) => e.kind === 'machine');
}

export function rollLootReward(pool: LootRouletteRewardDef[]): LootRouletteRewardDef {
  const total = pool.reduce((s, e) => s + e.weight, 0);
  let roll = Math.random() * total;
  for (const entry of pool) {
    roll -= entry.weight;
    if (roll <= 0) return entry;
  }
  return pool[pool.length - 1];
}

/** Precio de la máquina más barata del pool (referencia del pity) */
export function getLootRouletteReferenceMachinePrice(pool: LootRouletteRewardDef[]): number {
  let minPrice = Infinity;
  for (const entry of pool) {
    if (entry.kind !== 'machine' || !entry.machineType) continue;
    const price = MACHINE_CONFIGS[entry.machineType]?.price;
    if (price != null && price < minPrice) minPrice = price;
  }
  return Number.isFinite(minPrice) ? minPrice : 18;
}

/**
 * Giro con pity: a partir del 90 % del precio de referencia aumenta peso de máquinas;
 * al llegar al 100 % garantiza una máquina del pool.
 */
export function rollLootRewardWithPity(
  pool: LootRouletteRewardDef[],
  cumulativeSpend: number,
  referenceMachinePrice: number
): LootRouletteRewardDef {
  const machines = pool.filter((e) => e.kind === 'machine');
  if (machines.length === 0) return rollLootReward(pool);

  const pityStart = referenceMachinePrice * LOOT_ROULETTE_PITY_SPEND_RATE;

  if (cumulativeSpend >= referenceMachinePrice) {
    return rollLootReward(machines);
  }

  if (cumulativeSpend >= pityStart) {
    const span = referenceMachinePrice - pityStart;
    const progress = span > 0 ? (cumulativeSpend - pityStart) / span : 1;
    const machineBoost = 8 + progress * 27;
    const boosted = pool.map((e) =>
      e.kind === 'machine' ? { ...e, weight: e.weight * machineBoost } : e
    );
    return rollLootReward(boosted);
  }

  return rollLootReward(pool);
}

export function rollLootRewardForTier(
  tier: LootRouletteTier,
  spendSinceMachine: number
): LootRouletteRewardDef {
  const referencePrice = getLootRouletteReferenceMachinePrice(tier.pool);
  const spendForPity = spendSinceMachine + tier.price;
  return rollLootRewardWithPity(tier.pool, spendForPity, referencePrice);
}

export function nextLootRouletteSpend(
  spendSinceMachine: number,
  tierPrice: number,
  wonMachine: boolean
): number {
  if (wonMachine) return 0;
  return spendSinceMachine + tierPrice;
}

export interface LootSpinClientResult {
  tierId: string;
  reward: LootRouletteRewardDef;
  boxRolls?: { fragmentId: string; label: string; step: FragmentStep }[];
  asicId?: string;
  machineType?: MachineType;
}
