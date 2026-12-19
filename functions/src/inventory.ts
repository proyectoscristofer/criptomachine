import { logger } from 'firebase-functions/logger';
import type { Transaction } from 'firebase-admin/firestore';
import { HttpsError, economyOnCall } from './callable';
import {
  assertFarmIntegrity,
  recalcFarmTotalsFromAsics,
  round2,
} from './security';
import { canAddMachineToFarm } from './config/farmSlots';
import { assertFarmHasSlotForMachine } from './farmSlots';
import { db } from './firebaseAdmin';
import { MACHINE_CONFIGS } from './machines';
import { REPAIR_CYCLE_MS } from './machineBalance';
import { FARM_JOB_ASSIGNMENTS } from './farmJobs';
import {
  getEnergyCoveredUntil,
} from './energyCycle';
import {
  BOX_BULK_QUANTITIES,
  formatBoxRollSummary,
  parseSurpriseBoxLine,
  rollSurpriseBox,
  type BoxRollResult,
  type SurpriseBoxLine,
} from './surpriseBoxes';

const LISTINGS = 'marketplace_listings';

export type MachineDestination = 'farm' | 'inventory';

export interface InventoryAsic {
  id: string;
  type: string;
  level: number;
  status: 'active' | 'offline' | 'broken' | 'maintenance';
  durability: number;
  maxDurability?: number;
  energyCost: number;
  production: number;
  lastClaim: number;
  lastEnergyPaid?: number;
  createdAt: number;
  boughtAt: number;
  nextRepairDue?: number;
  offlineSince?: number;
  disasterPaused?: boolean;
  inventoryPaused?: boolean;
  profitMultiplier?: number;
  totalEarned?: number;
}

export interface UserInventoryDoc {
  uid: string;
  machines: InventoryAsic[];
  unopenedBoxes: Partial<Record<string, number>>;
  consumables?: Partial<Record<string, number>>;
  updatedAt: number;
}

interface FarmDoc {
  uid: string;
  asics: InventoryAsic[];
  totalProduction: number;
  totalEnergyCost: number;
  createdAt?: number;
  updatedAt: number;
}

interface UserLike {
  farmExtraSlots?: number;
  balance?: number;
  fragments?: Record<string, number>;
}

export function createAsicFromConfig(
  machineType: string,
  machineConfig: { energyCost: number; production: number; level?: number },
  asicId?: string
): InventoryAsic {
  const now = Date.now();
  return {
    id: asicId ?? `${machineType}-${now}`,
    type: machineType,
    level: machineConfig.level ?? 1,
    status: 'active',
    durability: 100,
    maxDurability: 100,
    energyCost: machineConfig.energyCost,
    production: machineConfig.production,
    lastClaim: now,
    lastEnergyPaid: now,
    profitMultiplier: 1,
    createdAt: now,
    boughtAt: now,
    nextRepairDue: now + REPAIR_CYCLE_MS,
  };
}

export async function assertMachineNotListed(
  transaction: Transaction,
  uid: string,
  asicId: string
): Promise<void> {
  const listingQuery = db.collection(LISTINGS).where('sellerId', '==', uid);
  const listingSnap = await transaction.get(listingQuery);
  for (const doc of listingSnap.docs) {
    const listing = doc.data() as { asic?: { id?: string } };
    if (listing.asic?.id === asicId) {
      throw new HttpsError(
        'failed-precondition',
        'Cancela el anuncio del marketplace antes de mover esta máquina'
      );
    }
  }
}

async function assertNoActiveFarmJob(
  transaction: Transaction,
  uid: string
): Promise<void> {
  const assignmentRef = db.collection(FARM_JOB_ASSIGNMENTS).doc(uid);
  const assignmentSnap = await transaction.get(assignmentRef);
  if (assignmentSnap.exists) {
    const data = assignmentSnap.data() as { active?: boolean };
    if (data.active) {
      throw new HttpsError(
        'failed-precondition',
        'No puedes guardar máquinas mientras un trabajador opera tu granja'
      );
    }
  }
}

function emptyInventory(uid: string): UserInventoryDoc {
  return {
    uid,
    machines: [],
    unopenedBoxes: {},
    updatedAt: Date.now(),
  };
}

function getEnergyPaidBase(asic: InventoryAsic): number {
  return asic.lastEnergyPaid ?? asic.boughtAt ?? asic.createdAt;
}

export function pauseAsicForInventory(asic: InventoryAsic, now = Date.now()): InventoryAsic {
  const paused: InventoryAsic = { ...asic, inventoryPaused: true };
  if (paused.offlineSince == null) {
    paused.offlineSince = now;
  }
  if (paused.status === 'active' && !paused.disasterPaused) {
    paused.status = 'offline';
  }
  return paused;
}

function shiftAsicTimersAfterInventory(asic: InventoryAsic, now: number): void {
  if (asic.offlineSince == null) return;
  const pausedMs = now - asic.offlineSince;
  if (pausedMs <= 0) {
    delete asic.offlineSince;
    return;
  }
  if (asic.lastClaim != null) asic.lastClaim += pausedMs;
  if (asic.nextRepairDue != null) asic.nextRepairDue += pausedMs;
  asic.lastEnergyPaid = getEnergyPaidBase(asic) + pausedMs;
  delete asic.offlineSince;
}

export function resumeAsicFromInventory(asic: InventoryAsic, now = Date.now()): InventoryAsic {
  const resumed: InventoryAsic = { ...asic };
  delete resumed.inventoryPaused;
  shiftAsicTimersAfterInventory(resumed, now);
  if (resumed.disasterPaused) return resumed;
  if (resumed.status === 'offline' && getEnergyCoveredUntil(resumed) > now) {
    resumed.status = resumed.durability < 5 ? 'maintenance' : 'active';
  }
  return resumed;
}

export async function addMachineToFarmOrInventory(
  transaction: Transaction,
  uid: string,
  asic: InventoryAsic,
  user: Pick<UserLike, 'farmExtraSlots'>
): Promise<{ destination: MachineDestination; asicId: string }> {
  const farmRef = db.collection('farms').doc(uid);
  const inventoryRef = db.collection('inventory').doc(uid);
  const [farmSnap, inventorySnap] = await Promise.all([
    transaction.get(farmRef),
    transaction.get(inventoryRef),
  ]);

  const farmData = farmSnap.exists ? (farmSnap.data() as FarmDoc) : null;
  const machineCount = farmData?.asics.length ?? 0;
  const now = Date.now();

  if (canAddMachineToFarm(machineCount, user.farmExtraSlots)) {
    const updatedAsics = farmData ? [...farmData.asics, asic] : [asic];
    assertFarmIntegrity(updatedAsics, MACHINE_CONFIGS);
    const totals = recalcFarmTotalsFromAsics(updatedAsics);
    if (farmSnap.exists && farmData) {
      transaction.update(farmRef, {
        asics: updatedAsics,
        ...totals,
        updatedAt: now,
      });
    } else {
      transaction.set(farmRef, {
        uid,
        asics: updatedAsics,
        ...totals,
        createdAt: now,
        updatedAt: now,
      });
    }
    return { destination: 'farm', asicId: asic.id };
  }

  const inventory = inventorySnap.exists
    ? (inventorySnap.data() as UserInventoryDoc)
    : emptyInventory(uid);
  const machines = [...(inventory.machines ?? []), pauseAsicForInventory(asic, now)];
  if (inventorySnap.exists) {
    transaction.update(inventoryRef, { machines, updatedAt: now });
  } else {
    transaction.set(inventoryRef, {
      uid,
      machines,
      unopenedBoxes: inventory.unopenedBoxes ?? {},
      updatedAt: now,
    });
  }
  return { destination: 'inventory', asicId: asic.id };
}

export async function addUnopenedBoxesToInventory(
  transaction: Transaction,
  uid: string,
  line: SurpriseBoxLine,
  quantity: number
): Promise<void> {
  const inventoryRef = db.collection('inventory').doc(uid);
  const inventorySnap = await transaction.get(inventoryRef);
  const now = Date.now();
  const inventory = inventorySnap.exists
    ? (inventorySnap.data() as UserInventoryDoc)
    : emptyInventory(uid);
  const unopenedBoxes = { ...(inventory.unopenedBoxes ?? {}) };
  unopenedBoxes[line] = (unopenedBoxes[line] ?? 0) + quantity;

  if (inventorySnap.exists) {
    transaction.update(inventoryRef, { unopenedBoxes, updatedAt: now });
  } else {
    transaction.set(inventoryRef, {
      uid,
      machines: inventory.machines ?? [],
      unopenedBoxes,
      updatedAt: now,
    });
  }
}

export const deployMachineFromInventory = economyOnCall(
  'deployMachineFromInventory',
  async (data, auth) => {
    if (!auth) {
      throw new HttpsError('unauthenticated', 'Must be authenticated');
    }

    const uid = auth.uid;
    const asicId = String(data?.asicId ?? '').trim();
    if (!asicId) {
      throw new HttpsError('invalid-argument', 'asicId required');
    }

    const result = await db.runTransaction(async (transaction) => {
      const userRef = db.collection('users').doc(uid);
      const farmRef = db.collection('farms').doc(uid);
      const inventoryRef = db.collection('inventory').doc(uid);

      const [userSnap, farmSnap, inventorySnap] = await Promise.all([
        transaction.get(userRef),
        transaction.get(farmRef),
        transaction.get(inventoryRef),
      ]);

      if (!userSnap.exists) {
        throw new HttpsError('not-found', 'User not found');
      }
      if (!inventorySnap.exists) {
        throw new HttpsError('not-found', 'Inventario vacío');
      }

      const user = userSnap.data() as UserLike;
      const farm = farmSnap.exists ? (farmSnap.data() as FarmDoc) : null;
      const inventory = inventorySnap.data() as UserInventoryDoc;
      const machineCount = farm?.asics.length ?? 0;

      assertFarmHasSlotForMachine(machineCount, user);

      const idx = (inventory.machines ?? []).findIndex((m) => m.id === asicId);
      if (idx < 0) {
        throw new HttpsError('not-found', 'Máquina no encontrada en inventario');
      }

      const now = Date.now();
      const [asic] = inventory.machines.splice(idx, 1);
      const resumed = resumeAsicFromInventory(asic, now);
      const updatedFarmAsics = farm ? [...farm.asics, resumed] : [resumed];
      assertFarmIntegrity(updatedFarmAsics, MACHINE_CONFIGS);
      const totals = recalcFarmTotalsFromAsics(updatedFarmAsics);

      transaction.update(inventoryRef, {
        machines: inventory.machines,
        updatedAt: now,
      });

      if (farmSnap.exists && farm) {
        transaction.update(farmRef, {
          asics: updatedFarmAsics,
          ...totals,
          updatedAt: now,
        });
      } else {
        transaction.set(farmRef, {
          uid,
          asics: updatedFarmAsics,
          ...totals,
          createdAt: now,
          updatedAt: now,
        });
      }

      return {
        success: true,
        message: 'Máquina instalada en la granja',
        data: { asicId, destination: 'farm' as const, machineType: asic.type },
      };
    });

    logger.info('deployMachineFromInventory', { uid, asicId });
    return result;
  }
);

export const storeMachineInInventory = economyOnCall(
  'storeMachineInInventory',
  async (data, auth) => {
    if (!auth) {
      throw new HttpsError('unauthenticated', 'Must be authenticated');
    }

    const uid = auth.uid;
    const asicId = String(data?.asicId ?? '').trim();
    if (!asicId) {
      throw new HttpsError('invalid-argument', 'asicId required');
    }

    const result = await db.runTransaction(async (transaction) => {
      const farmRef = db.collection('farms').doc(uid);
      const inventoryRef = db.collection('inventory').doc(uid);

      const [farmSnap, inventorySnap] = await Promise.all([
        transaction.get(farmRef),
        transaction.get(inventoryRef),
      ]);

      if (!farmSnap.exists) {
        throw new HttpsError('not-found', 'Farm not found');
      }

      await assertMachineNotListed(transaction, uid, asicId);
      await assertNoActiveFarmJob(transaction, uid);

      const farm = farmSnap.data() as FarmDoc;
      const idx = farm.asics.findIndex((m) => m.id === asicId);
      if (idx < 0) {
        throw new HttpsError('not-found', 'ASIC not found');
      }

      const asic = farm.asics[idx];
      if (asic.disasterPaused) {
        throw new HttpsError(
          'failed-precondition',
          'Reanuda la máquina antes de guardarla en inventario'
        );
      }

      const updatedFarmAsics = farm.asics.filter((m) => m.id !== asicId);
      const totals = recalcFarmTotalsFromAsics(updatedFarmAsics);
      const now = Date.now();
      const inventory = inventorySnap.exists
        ? (inventorySnap.data() as UserInventoryDoc)
        : emptyInventory(uid);
      const machines = [...(inventory.machines ?? []), pauseAsicForInventory(asic, now)];

      transaction.update(farmRef, {
        asics: updatedFarmAsics,
        ...totals,
        updatedAt: now,
      });

      if (inventorySnap.exists) {
        transaction.update(inventoryRef, { machines, updatedAt: now });
      } else {
        transaction.set(inventoryRef, {
          uid,
          machines,
          unopenedBoxes: inventory.unopenedBoxes ?? {},
          updatedAt: now,
        });
      }

      return {
        success: true,
        message: 'Máquina guardada en inventario',
        data: { asicId, destination: 'inventory' as const, machineType: asic.type },
      };
    });

    logger.info('storeMachineInInventory', { uid, asicId });
    return result;
  }
);

export const openSurpriseBox = economyOnCall('openSurpriseBox', async (data, auth) => {
  try {
    if (!auth) {
      throw new HttpsError('unauthenticated', 'Must be authenticated');
    }

    const uid = auth.uid;
    const line = parseSurpriseBoxLine(data?.line);
    if (!line) {
      throw new HttpsError('invalid-argument', 'Box not available');
    }

    const qty = Math.floor(Number(data?.quantity ?? 1));
    if (!BOX_BULK_QUANTITIES.includes(qty as (typeof BOX_BULK_QUANTITIES)[number])) {
      throw new HttpsError('invalid-argument', 'Invalid quantity (1, 3, 5 or 10)');
    }

    const openResult = await db.runTransaction(async (transaction) => {
      const userRef = db.collection('users').doc(uid);
      const inventoryRef = db.collection('inventory').doc(uid);

      const [userSnap, inventorySnap] = await Promise.all([
        transaction.get(userRef),
        transaction.get(inventoryRef),
      ]);

      if (!userSnap.exists) {
        throw new HttpsError('not-found', 'User not found');
      }
      if (!inventorySnap.exists) {
        throw new HttpsError('failed-precondition', 'No tienes cajas de esta línea');
      }

      const userData = userSnap.data() as UserLike;
      const inventory = inventorySnap.data() as UserInventoryDoc;
      const available = inventory.unopenedBoxes?.[line] ?? 0;
      if (available < qty) {
        throw new HttpsError(
          'failed-precondition',
          `Solo tienes ${available} caja(s) de esta línea`
        );
      }

      const fragments = { ...(userData.fragments ?? {}) };
      const rolls: BoxRollResult[] = [];

      for (let i = 0; i < qty; i++) {
        const boxRolls = rollSurpriseBox(line);
        rolls.push(...boxRolls);
        for (const roll of boxRolls) {
          fragments[roll.fragmentId] = (fragments[roll.fragmentId] ?? 0) + 1;
        }
      }

      const unopenedBoxes = { ...(inventory.unopenedBoxes ?? {}) };
      const remaining = available - qty;
      if (remaining > 0) {
        unopenedBoxes[line] = remaining;
      } else {
        delete unopenedBoxes[line];
      }

      const now = Date.now();
      transaction.update(inventoryRef, { unopenedBoxes, updatedAt: now });
      transaction.update(userRef, {
        fragments,
        updatedAt: now,
      });

      return {
        success: true,
        message: `Opened ${qty} box(es): ${formatBoxRollSummary(rolls)}`,
        data: {
          rolls,
          quantity: qty,
          line,
          fragments,
          unopenedBoxes,
        },
      };
    });

    logger.info('openSurpriseBox completed', { uid, line, quantity: qty });
    return openResult;
  } catch (error: unknown) {
    logger.error('openSurpriseBox error:', error);
    if (error instanceof HttpsError) throw error;
    throw new HttpsError(
      'internal',
      error instanceof Error ? error.message : 'Could not open box'
    );
  }
});
