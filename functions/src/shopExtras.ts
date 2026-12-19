import { HttpsError, economyOnCall } from './callable';
import { assertBalance, round2 } from './security';
import { db } from './firebaseAdmin';
import {
  applyTornadoShieldRestore,
  applyBlizzardShieldUnfreeze,
  type ActiveNaturalDisasterDoc,
} from './naturalDisasters';

interface FarmAsicForTotals {
  status: string;
  production: number;
  energyCost: number;
  durability: number;
  maxDurability?: number;
}

function recalcFarmTotalsFromAsics(asics: FarmAsicForTotals[]) {
  const active = asics.filter((a) => a.status === 'active');
  return {
    totalProduction: round2(active.reduce((s, a) => s + a.production, 0)),
    totalEnergyCost: round2(active.reduce((s, a) => s + a.energyCost, 0)),
  };
}

export type ShopExtraId =
  | 'storm_shield'
  | 'tornado_shield'
  | 'blizzard_shield'
  | 'sandstorm_shield';

const VALID_EXTRAS = new Set<ShopExtraId>([
  'storm_shield',
  'tornado_shield',
  'blizzard_shield',
  'sandstorm_shield',
]);

const SHOP_EXTRA_PRICES: Record<ShopExtraId, number> = {
  storm_shield: 50,
  tornado_shield: 50,
  blizzard_shield: 50,
  sandstorm_shield: 50,
};

function parseShopExtraId(raw: unknown): ShopExtraId | null {
  if (typeof raw !== 'string') return null;
  const id = raw.trim() as ShopExtraId;
  return VALID_EXTRAS.has(id) ? id : null;
}

function getConsumables(
  data: { consumables?: Partial<Record<string, number>> } | undefined
): Partial<Record<ShopExtraId, number>> {
  return { ...(data?.consumables ?? {}) };
}

export const buyShopExtra = economyOnCall('buyShopExtra', async (data, auth) => {
  if (!auth) {
    throw new HttpsError('unauthenticated', 'Must be authenticated');
  }

  const itemId = parseShopExtraId(data?.itemId);
  if (!itemId) {
    throw new HttpsError('invalid-argument', 'Invalid shop extra');
  }

  const price = SHOP_EXTRA_PRICES[itemId];
  const uid = auth.uid;

  const result = await db.runTransaction(async (transaction) => {
    const userRef = db.collection('users').doc(uid);
    const inventoryRef = db.collection('inventory').doc(uid);
    const userSnap = await transaction.get(userRef);
    const inventorySnap = await transaction.get(inventoryRef);

    if (!userSnap.exists) {
      throw new HttpsError('not-found', 'User not found');
    }

    const userData = userSnap.data() as { balance: number };
    assertBalance(userData.balance);
    if (userData.balance < price) {
      throw new HttpsError('failed-precondition', 'Insufficient balance');
    }

    const newBalance = round2(userData.balance - price);
    assertBalance(newBalance);
    const now = Date.now();
    const consumables = getConsumables(inventorySnap.data() as { consumables?: Partial<Record<string, number>> });
    consumables[itemId] = (consumables[itemId] ?? 0) + 1;

    if (inventorySnap.exists) {
      transaction.update(inventoryRef, { consumables, updatedAt: now });
    } else {
      transaction.set(inventoryRef, {
        uid,
        machines: [],
        unopenedBoxes: {},
        consumables,
        updatedAt: now,
      });
    }

    transaction.update(userRef, { balance: newBalance, updatedAt: now });

    return {
      success: true,
      message: 'Extra item purchased',
      data: {
        itemId,
        price,
        newBalance,
        owned: consumables[itemId] ?? 0,
      },
    };
  });

  return result;
});

export const useStormShield = economyOnCall('useStormShield', async (_data, auth) => {
  if (!auth) {
    throw new HttpsError('unauthenticated', 'Must be authenticated');
  }

  const uid = auth.uid;
  const now = Date.now();

  const result = await db.runTransaction(async (transaction) => {
    const userRef = db.collection('users').doc(uid);
    const inventoryRef = db.collection('inventory').doc(uid);
    const disasterRef = db.collection('config').doc('naturalDisaster');

    const [userSnap, inventorySnap, disasterSnap] = await Promise.all([
      transaction.get(userRef),
      transaction.get(inventoryRef),
      transaction.get(disasterRef),
    ]);

    if (!userSnap.exists) {
      throw new HttpsError('not-found', 'User not found');
    }
    if (!inventorySnap.exists) {
      throw new HttpsError('failed-precondition', 'No storm shield in inventory');
    }

    const disaster = disasterSnap.exists
      ? (disasterSnap.data() as ActiveNaturalDisasterDoc)
      : null;
    if (!disaster || now >= disaster.endsAt || disaster.type !== 'storm') {
      throw new HttpsError('failed-precondition', 'No active electrical storm');
    }

    const userData = userSnap.data() as { stormShieldUntil?: number };
    if ((userData.stormShieldUntil ?? 0) > now) {
      throw new HttpsError('failed-precondition', 'Storm shield already active');
    }

    const consumables = getConsumables(inventorySnap.data() as { consumables?: Partial<Record<string, number>> });
    const owned = consumables.storm_shield ?? 0;
    if (owned <= 0) {
      throw new HttpsError('failed-precondition', 'No storm shield in inventory');
    }

    consumables.storm_shield = owned - 1;
    if (consumables.storm_shield <= 0) {
      delete consumables.storm_shield;
    }

    transaction.update(inventoryRef, { consumables, updatedAt: now });
    transaction.update(userRef, {
      stormShieldUntil: disaster.endsAt,
      updatedAt: now,
    });

    return {
      success: true,
      message: 'Storm shield activated',
      data: {
        stormShieldUntil: disaster.endsAt,
        remaining: consumables.storm_shield ?? 0,
      },
    };
  });

  return result;
});

export const useTornadoShield = economyOnCall('useTornadoShield', async (_data, auth) => {
  if (!auth) {
    throw new HttpsError('unauthenticated', 'Must be authenticated');
  }

  const uid = auth.uid;
  const now = Date.now();

  const result = await db.runTransaction(async (transaction) => {
    const userRef = db.collection('users').doc(uid);
    const inventoryRef = db.collection('inventory').doc(uid);
    const farmRef = db.collection('farms').doc(uid);
    const disasterRef = db.collection('config').doc('naturalDisaster');

    const [userSnap, inventorySnap, farmSnap, disasterSnap] = await Promise.all([
      transaction.get(userRef),
      transaction.get(inventoryRef),
      transaction.get(farmRef),
      transaction.get(disasterRef),
    ]);

    if (!userSnap.exists) {
      throw new HttpsError('not-found', 'User not found');
    }
    if (!inventorySnap.exists) {
      throw new HttpsError('failed-precondition', 'No structural reinforcement in inventory');
    }
    if (!farmSnap.exists) {
      throw new HttpsError('not-found', 'Farm not found');
    }

    const disaster = disasterSnap.exists
      ? (disasterSnap.data() as ActiveNaturalDisasterDoc)
      : null;
    if (!disaster || now >= disaster.endsAt || disaster.type !== 'tornado') {
      throw new HttpsError('failed-precondition', 'No active tornado');
    }

    const userData = userSnap.data() as { tornadoShieldUntil?: number };
    if ((userData.tornadoShieldUntil ?? 0) > now) {
      throw new HttpsError('failed-precondition', 'Structural reinforcement already active');
    }

    const consumables = getConsumables(inventorySnap.data() as { consumables?: Partial<Record<string, number>> });
    const owned = consumables.tornado_shield ?? 0;
    if (owned <= 0) {
      throw new HttpsError('failed-precondition', 'No structural reinforcement in inventory');
    }

    consumables.tornado_shield = owned - 1;
    if (consumables.tornado_shield <= 0) {
      delete consumables.tornado_shield;
    }

    const farmData = farmSnap.data() as { asics: FarmAsicForTotals[] };
    const asics = farmData.asics.map((a) => ({ ...a }));
    applyTornadoShieldRestore(asics);
    const totals = recalcFarmTotalsFromAsics(asics);

    transaction.update(inventoryRef, { consumables, updatedAt: now });
    transaction.update(userRef, {
      tornadoShieldUntil: disaster.endsAt,
      updatedAt: now,
    });
    transaction.update(farmRef, {
      asics,
      ...totals,
      updatedAt: now,
    });

    return {
      success: true,
      message: 'Structural reinforcement activated',
      data: {
        tornadoShieldUntil: disaster.endsAt,
        remaining: consumables.tornado_shield ?? 0,
      },
    };
  });

  return result;
});

export const useBlizzardShield = economyOnCall('useBlizzardShield', async (_data, auth) => {
  if (!auth) {
    throw new HttpsError('unauthenticated', 'Must be authenticated');
  }

  const uid = auth.uid;
  const now = Date.now();

  const result = await db.runTransaction(async (transaction) => {
    const userRef = db.collection('users').doc(uid);
    const inventoryRef = db.collection('inventory').doc(uid);
    const farmRef = db.collection('farms').doc(uid);
    const disasterRef = db.collection('config').doc('naturalDisaster');

    const [userSnap, inventorySnap, farmSnap, disasterSnap] = await Promise.all([
      transaction.get(userRef),
      transaction.get(inventoryRef),
      transaction.get(farmRef),
      transaction.get(disasterRef),
    ]);

    if (!userSnap.exists) {
      throw new HttpsError('not-found', 'User not found');
    }
    if (!inventorySnap.exists) {
      throw new HttpsError('failed-precondition', 'No thermal blanket in inventory');
    }
    if (!farmSnap.exists) {
      throw new HttpsError('not-found', 'Farm not found');
    }

    const disaster = disasterSnap.exists
      ? (disasterSnap.data() as ActiveNaturalDisasterDoc)
      : null;
    if (!disaster || now >= disaster.endsAt || disaster.type !== 'blizzard') {
      throw new HttpsError('failed-precondition', 'No active blizzard');
    }

    const userData = userSnap.data() as { blizzardShieldUntil?: number };
    if ((userData.blizzardShieldUntil ?? 0) > now) {
      throw new HttpsError('failed-precondition', 'Thermal blanket already active');
    }

    const consumables = getConsumables(inventorySnap.data() as { consumables?: Partial<Record<string, number>> });
    const owned = consumables.blizzard_shield ?? 0;
    if (owned <= 0) {
      throw new HttpsError('failed-precondition', 'No thermal blanket in inventory');
    }

    consumables.blizzard_shield = owned - 1;
    if (consumables.blizzard_shield <= 0) {
      delete consumables.blizzard_shield;
    }

    const farmData = farmSnap.data() as {
      asics: (FarmAsicForTotals & {
        disasterPaused?: boolean;
        offlineSince?: number;
        lastClaim?: number;
        nextRepairDue?: number;
      })[];
    };
    const asics = farmData.asics.map((a) => ({ ...a }));
    applyBlizzardShieldUnfreeze(asics);
    const totals = recalcFarmTotalsFromAsics(asics);

    transaction.update(inventoryRef, { consumables, updatedAt: now });
    transaction.update(userRef, {
      blizzardShieldUntil: disaster.endsAt,
      updatedAt: now,
    });
    transaction.update(farmRef, {
      asics,
      ...totals,
      updatedAt: now,
    });

    return {
      success: true,
      message: 'Thermal blanket activated',
      data: {
        blizzardShieldUntil: disaster.endsAt,
        remaining: consumables.blizzard_shield ?? 0,
      },
    };
  });

  return result;
});

export const useSandstormShield = economyOnCall('useSandstormShield', async (_data, auth) => {
  if (!auth) {
    throw new HttpsError('unauthenticated', 'Must be authenticated');
  }

  const uid = auth.uid;
  const now = Date.now();

  const result = await db.runTransaction(async (transaction) => {
    const userRef = db.collection('users').doc(uid);
    const inventoryRef = db.collection('inventory').doc(uid);
    const disasterRef = db.collection('config').doc('naturalDisaster');

    const [userSnap, inventorySnap, disasterSnap] = await Promise.all([
      transaction.get(userRef),
      transaction.get(inventoryRef),
      transaction.get(disasterRef),
    ]);

    if (!userSnap.exists) {
      throw new HttpsError('not-found', 'User not found');
    }
    if (!inventorySnap.exists) {
      throw new HttpsError('failed-precondition', 'No sand filters in inventory');
    }

    const disaster = disasterSnap.exists
      ? (disasterSnap.data() as ActiveNaturalDisasterDoc)
      : null;
    if (!disaster || now >= disaster.endsAt || disaster.type !== 'sandstorm') {
      throw new HttpsError('failed-precondition', 'No active sandstorm');
    }

    const userData = userSnap.data() as { sandstormShieldUntil?: number };
    if ((userData.sandstormShieldUntil ?? 0) > now) {
      throw new HttpsError('failed-precondition', 'Sand filters already active');
    }

    const consumables = getConsumables(inventorySnap.data() as { consumables?: Partial<Record<string, number>> });
    const owned = consumables.sandstorm_shield ?? 0;
    if (owned <= 0) {
      throw new HttpsError('failed-precondition', 'No sand filters in inventory');
    }

    consumables.sandstorm_shield = owned - 1;
    if (consumables.sandstorm_shield <= 0) {
      delete consumables.sandstorm_shield;
    }

    transaction.update(inventoryRef, { consumables, updatedAt: now });
    transaction.update(userRef, {
      sandstormShieldUntil: disaster.endsAt,
      updatedAt: now,
    });

    return {
      success: true,
      message: 'Sand filters activated',
      data: {
        sandstormShieldUntil: disaster.endsAt,
        remaining: consumables.sandstorm_shield ?? 0,
      },
    };
  });

  return result;
});
