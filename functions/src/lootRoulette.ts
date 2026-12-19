import { logger } from 'firebase-functions/logger';
import { HttpsError, economyOnCall } from './callable';
import { assertBalance, round2 } from './security';
import { db } from './firebaseAdmin';
import { MACHINE_CONFIGS } from './machines';
import {
  addMachineToFarmOrInventory,
  addUnopenedBoxesToInventory,
  createAsicFromConfig,
} from './inventory';
import type { SurpriseBoxLine } from './surpriseBoxes';

/** Fragmentos por caja ganada en la ruleta de premios (≠ cajas de tienda) */
const FRAGMENTS_PER_LOOT_ROULETTE_BOX = 30;

/** Al alcanzar el 90 % del precio de la máquina de referencia, sube la probabilidad de máquina */
const LOOT_ROULETTE_PITY_SPEND_RATE = 0.9;

type MachineLine =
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

type LootRewardKind = 'fragment' | 'box' | 'machine';

interface LootRewardDef {
  id: string;
  kind: LootRewardKind;
  label: string;
  tier: FragmentStep;
  weight: number;
  line: MachineLine;
  fragmentId?: string;
  boxLine?: MachineLine;
  machineType?: string;
}

interface LootTier {
  id: string;
  price: number;
  pool: LootRewardDef[];
}

/** Keep in sync with src/config/lootRoulette.ts */
const LOOT_TIERS: LootTier[] = [
  {
    id: 'standard',
    price: 4,
    pool: [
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
    ],
  },
];

const SURPRISE_BOXES: {
  line: MachineLine;
  weights: [number, number, number, number, number];
}[] = [
  { line: 'spark', weights: [40, 28, 18, 10, 4] },
  { line: 'andromeda', weights: [38, 28, 18, 11, 5] },
  { line: 'nebula', weights: [35, 27, 20, 12, 6] },
  { line: 'titangrid', weights: [34, 26, 21, 13, 6] },
  { line: 'voidrunner', weights: [32, 25, 22, 14, 7] },
  { line: 'genesisprime', weights: [30, 24, 23, 15, 8] },
];

const SERIES_LABELS: Record<MachineLine, string> = {
  spark: 'SPARK',
  andromeda: 'ANDROMEDA',
  nebula: 'NEBULA',
  titangrid: 'TITAN-GRID',
  voidrunner: 'VOID-RUNNER',
  genesisprime: 'GENESIS-PRIME',
  ironfoundry: 'IRON-FOUNDRY',
  coredrill: 'CORE-DRILL',
  fluxreactor: 'FLUX-REACTOR',
  steelforge: 'STEEL-FORGE',
  gridmaster: 'GRID-MASTER',
  megahash: 'MEGA-HASH',
};

interface BoxRollResult {
  fragmentId: string;
  label: string;
  step: FragmentStep;
}

interface User {
  balance: number;
  fragments?: Record<string, number>;
  farmExtraSlots?: number;
  lootRouletteSpendSinceMachine?: number;
}

interface ASIC {
  id: string;
  type: string;
  level: number;
  status: string;
  durability: number;
  maxDurability: number;
  energyCost: number;
  production: number;
  lastClaim: number;
  lastEnergyPaid: number;
  profitMultiplier: number;
  createdAt: number;
  boughtAt: number;
  nextRepairDue: number;
}

interface Farm {
  asics: ASIC[];
  totalProduction: number;
  totalEnergyCost: number;
}

function rollLootReward(pool: LootRewardDef[]): LootRewardDef {
  const total = pool.reduce((s, e) => s + e.weight, 0);
  let roll = Math.random() * total;
  for (const entry of pool) {
    roll -= entry.weight;
    if (roll <= 0) return entry;
  }
  return pool[pool.length - 1];
}

function getReferenceMachinePrice(pool: LootRewardDef[]): number {
  let minPrice = Infinity;
  for (const entry of pool) {
    if (entry.kind !== 'machine' || !entry.machineType) continue;
    const price = MACHINE_CONFIGS[entry.machineType]?.price;
    if (price != null && price < minPrice) minPrice = price;
  }
  return Number.isFinite(minPrice) ? minPrice : 18;
}

function rollLootRewardWithPity(
  pool: LootRewardDef[],
  cumulativeSpend: number,
  referenceMachinePrice: number
): LootRewardDef {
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

function pickWeightedFragmentStep(weights: [number, number, number, number, number]): FragmentStep {
  const total = weights.reduce((a, b) => a + b, 0);
  let roll = Math.random() * total;
  for (let i = 0; i < 5; i++) {
    roll -= weights[i];
    if (roll <= 0) return (i + 1) as FragmentStep;
  }
  return 5;
}

function rollLootRouletteBox(line: MachineLine): BoxRollResult[] {
  const box = SURPRISE_BOXES.find((b) => b.line === line);
  if (!box) return [];

  const results: BoxRollResult[] = [];
  for (let i = 0; i < FRAGMENTS_PER_LOOT_ROULETTE_BOX; i++) {
    const step = pickWeightedFragmentStep(box.weights);
    const fragmentId = `${line}-evo-${step}`;
    results.push({
      fragmentId,
      label: `${SERIES_LABELS[line]} · EVO ${step}`,
      step,
    });
  }
  return results;
}

function tierHasMachines(tier: LootTier): boolean {
  return tier.pool.some((e) => e.kind === 'machine');
}

export const buyLootRouletteSpin = economyOnCall('buyLootRouletteSpin', async (data, auth) => {
  try {
    if (!auth) {
      throw new HttpsError('unauthenticated', 'Must be authenticated');
    }

    const uid = auth.uid;
    const tierId = typeof data?.tierId === 'string' ? data.tierId.trim() : '';
    const tier = LOOT_TIERS.find((t) => t.id === tierId);
    if (!tier) {
      throw new HttpsError('invalid-argument', 'Roulette not available');
    }

    const result = await db.runTransaction(async (transaction) => {
      const userRef = db.collection('users').doc(uid);
      const farmRef = db.collection('farms').doc(uid);
      const userSnap = await transaction.get(userRef);
      const farmSnap = await transaction.get(farmRef);

      if (!userSnap.exists) {
        throw new HttpsError('not-found', 'User not found');
      }

      const userData = userSnap.data() as User;
      assertBalance(userData.balance);

      if (userData.balance < tier.price) {
        throw new HttpsError('failed-precondition', 'Insufficient balance');
      }

      const farmData = farmSnap.exists ? (farmSnap.data() as Farm) : null;

      const spendBefore = userData.lootRouletteSpendSinceMachine ?? 0;
      const spendForPity = round2(spendBefore + tier.price);
      const referencePrice = getReferenceMachinePrice(tier.pool);
      const reward = rollLootRewardWithPity(tier.pool, spendForPity, referencePrice);
      const fragments = { ...(userData.fragments ?? {}) };
      let boxRolls: BoxRollResult[] | undefined;
      let asicId: string | undefined;
      let machineType: string | undefined;
      let destination: 'farm' | 'inventory' | undefined;
      let boxLine: SurpriseBoxLine | undefined;

      if (reward.kind === 'fragment' && reward.fragmentId) {
        fragments[reward.fragmentId] = (fragments[reward.fragmentId] ?? 0) + 1;
      } else if (reward.kind === 'box' && reward.boxLine) {
        boxLine = reward.boxLine as SurpriseBoxLine;
        await addUnopenedBoxesToInventory(transaction, uid, boxLine, 1);
        destination = 'inventory';
      } else if (reward.kind === 'machine' && reward.machineType) {
        const machineConfig = MACHINE_CONFIGS[reward.machineType];
        if (!machineConfig) {
          throw new HttpsError('internal', 'Invalid machine reward');
        }

        machineType = reward.machineType;
        asicId = `${machineType}-${Date.now()}`;
        const newAsic = createAsicFromConfig(machineType, machineConfig, asicId);
        const routed = await addMachineToFarmOrInventory(transaction, uid, newAsic, userData);
        destination = routed.destination;
      }

      const newBalance = round2(userData.balance - tier.price);
      assertBalance(newBalance);
      const now = Date.now();
      const newLootSpend = reward.kind === 'machine' ? 0 : spendForPity;

      transaction.update(userRef, {
        balance: newBalance,
        fragments,
        lootRouletteSpendSinceMachine: newLootSpend,
        updatedAt: now,
      });

      return {
        success: true,
        message: `Loot roulette: ${reward.label}`,
        data: {
          tierId: tier.id,
          reward,
          boxRolls,
          boxLine,
          asicId,
          machineType,
          destination,
          newBalance,
          fragments,
        },
      };
    });

    logger.info('buyLootRouletteSpin completed', { uid, tierId });
    return result;
  } catch (error: unknown) {
    logger.error('buyLootRouletteSpin error:', error);
    if (error instanceof HttpsError) {
      throw error;
    }
    const message = error instanceof Error ? error.message : 'Could not spin roulette';
    throw new HttpsError('internal', message);
  }
});
