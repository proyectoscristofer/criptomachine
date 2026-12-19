import { logger } from 'firebase-functions/logger';
import { HttpsError, economyOnCall } from './callable';
import { assertBalance, round2 } from './security';
import { db } from './firebaseAdmin';
import { FRAGMENTS_PER_BOX } from './systemBuybackPricing';
import { surpriseBoxPriceForIndustrialV1 } from './machineBalance';

export type SurpriseBoxLine =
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

export const BOX_BULK_QUANTITIES = [1, 3, 5, 10] as const;

const VALID_LINES = new Set<SurpriseBoxLine>([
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

const SURPRISE_BOXES: {
  line: SurpriseBoxLine;
  name: string;
  price: number;
  weights: [number, number, number, number, number];
}[] = [
  { line: 'spark', name: 'Caja SPARK', price: 1, weights: [40, 28, 18, 10, 4] },
  { line: 'andromeda', name: 'Caja ANDROMEDA', price: 1.5, weights: [38, 28, 18, 11, 5] },
  { line: 'nebula', name: 'Caja NEBULA', price: 2.5, weights: [35, 27, 20, 12, 6] },
  { line: 'titangrid', name: 'Caja TITAN-GRID', price: 4, weights: [34, 26, 21, 13, 6] },
  { line: 'voidrunner', name: 'Caja VOID-RUNNER', price: 6, weights: [32, 25, 22, 14, 7] },
  { line: 'genesisprime', name: 'Caja GENESIS-PRIME', price: 9, weights: [30, 24, 23, 15, 8] },
  { line: 'ironfoundry', name: 'Caja IRON-FOUNDRY', price: surpriseBoxPriceForIndustrialV1(380), weights: [28, 24, 22, 16, 10] },
  { line: 'coredrill', name: 'Caja CORE-DRILL', price: surpriseBoxPriceForIndustrialV1(420), weights: [27, 24, 22, 17, 10] },
  { line: 'fluxreactor', name: 'Caja FLUX-REACTOR', price: surpriseBoxPriceForIndustrialV1(460), weights: [26, 23, 22, 18, 11] },
  { line: 'steelforge', name: 'Caja STEEL-FORGE', price: surpriseBoxPriceForIndustrialV1(500), weights: [25, 23, 21, 19, 12] },
  { line: 'gridmaster', name: 'Caja GRID-MASTER', price: surpriseBoxPriceForIndustrialV1(540), weights: [24, 22, 21, 20, 13] },
  { line: 'megahash', name: 'Caja MEGA-HASH', price: surpriseBoxPriceForIndustrialV1(580), weights: [23, 22, 20, 21, 14] },
];

const SERIES_LABELS: Record<SurpriseBoxLine, string> = {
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

export interface BoxRollResult {
  fragmentId: string;
  label: string;
  step: FragmentStep;
}

interface User {
  balance: number;
  fragments?: Record<string, number>;
}

function makeFragmentId(line: SurpriseBoxLine, step: FragmentStep): string {
  return `${line}-evo-${step}`;
}

function getFragmentLabel(line: SurpriseBoxLine, step: FragmentStep): string {
  return `${SERIES_LABELS[line]} · EVO ${step}`;
}

function pickWeightedFragmentStep(
  weights: [number, number, number, number, number]
): FragmentStep {
  const total = weights.reduce((a, b) => a + b, 0);
  let roll = Math.random() * total;
  for (let i = 0; i < 5; i++) {
    roll -= weights[i];
    if (roll <= 0) return (i + 1) as FragmentStep;
  }
  return 5;
}

export function rollSurpriseBox(line: SurpriseBoxLine): BoxRollResult[] {
  const box = SURPRISE_BOXES.find((b) => b.line === line);
  if (!box) return [];

  const results: BoxRollResult[] = [];
  for (let i = 0; i < FRAGMENTS_PER_BOX; i++) {
    const step = pickWeightedFragmentStep(box.weights);
    const fragmentId = makeFragmentId(line, step);
    results.push({
      fragmentId,
      label: getFragmentLabel(line, step),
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

export function parseSurpriseBoxLine(raw: unknown): SurpriseBoxLine | null {
  if (typeof raw !== 'string') return null;
  const line = raw.trim().toLowerCase() as SurpriseBoxLine;
  return VALID_LINES.has(line) ? line : null;
}

export const buySurpriseBox = economyOnCall('buySurpriseBox', async (data, auth) => {
  try {
    if (!auth) {
      throw new HttpsError('unauthenticated', 'Must be authenticated');
    }

    const uid = auth.uid;
    const line = parseSurpriseBoxLine(data?.line);
    if (!line) {
      throw new HttpsError('invalid-argument', 'Box not available');
    }

    const box = SURPRISE_BOXES.find((b) => b.line === line);
    if (!box) {
      throw new HttpsError('invalid-argument', 'Box not available');
    }

    const qty = Math.floor(Number(data?.quantity ?? 1));
    if (!BOX_BULK_QUANTITIES.includes(qty as (typeof BOX_BULK_QUANTITIES)[number])) {
      throw new HttpsError('invalid-argument', 'Invalid quantity (1, 3, 5 or 10)');
    }

    const totalCost = round2(box.price * qty);

    const result = await db.runTransaction(async (transaction) => {
      const userRef = db.collection('users').doc(uid);
      const userSnap = await transaction.get(userRef);

      if (!userSnap.exists) {
        throw new HttpsError('not-found', 'User not found');
      }

      const userData = userSnap.data() as User;
      assertBalance(userData.balance);

      if (userData.balance < totalCost) {
        throw new HttpsError('failed-precondition', 'Insufficient balance');
      }

      const newBalance = round2(userData.balance - totalCost);
      assertBalance(newBalance);
      const now = Date.now();

      const inventoryRef = db.collection('inventory').doc(uid);
      const inventorySnap = await transaction.get(inventoryRef);
      const unopenedBoxes = inventorySnap.exists
        ? { ...((inventorySnap.data() as { unopenedBoxes?: Record<string, number> }).unopenedBoxes ?? {}) }
        : {};
      unopenedBoxes[line] = (unopenedBoxes[line] ?? 0) + qty;

      if (inventorySnap.exists) {
        transaction.update(inventoryRef, { unopenedBoxes, updatedAt: now });
      } else {
        transaction.set(inventoryRef, {
          uid,
          machines: [],
          unopenedBoxes,
          updatedAt: now,
        });
      }

      transaction.update(userRef, {
        balance: newBalance,
        updatedAt: now,
      });

      const label = qty === 1 ? box.name : `${qty}× ${box.name}`;
      return {
        success: true,
        message: `${label} added to inventory`,
        data: {
          line,
          quantity: qty,
          totalCost,
          newBalance,
          destination: 'inventory' as const,
        },
      };
    });

    logger.info('buySurpriseBox completed', { uid, line, quantity: qty });
    return result;
  } catch (error: unknown) {
    logger.error('buySurpriseBox error:', error);
    if (error instanceof HttpsError) {
      throw error;
    }
    const message = error instanceof Error ? error.message : 'Could not buy box';
    throw new HttpsError('internal', message);
  }
});
