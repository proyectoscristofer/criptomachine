import { logger } from 'firebase-functions/logger';
import { HttpsError, legacyOnCall } from './callable';
import { admin, db } from './firebaseAdmin';
import { syncFarmEconomyFromConfig } from './asicEconomy';
import { recalcFarmTotalsFromAsics } from './security';
import { assertIsAdmin } from './admin';
import { enforceAdminRateLimit, type AdminAction } from './security';
import {
  applyDisasterStartEffects,
  clearDisasterFlagsFromAsics,
  DISASTER_DURATION_MS,
  type ActiveNaturalDisasterDoc,
  isNaturalDisasterType,
  type DisasterFarmAsic,
  type NaturalDisasterType,
} from './naturalDisasters';

const DISASTER_CONFIG_REF = () => db.collection('config').doc('naturalDisaster');

interface AdminAuth {
  uid: string;
  token: { email?: string };
}

interface FarmAsicDoc {
  id: string;
  type: string;
  status: string;
  production: number;
  energyCost: number;
  durability: number;
  maxDurability?: number;
  disasterPaused?: boolean;
  offlineSince?: number;
  lastClaim?: number;
  nextRepairDue?: number;
  [key: string]: unknown;
}

interface FarmDoc {
  uid: string;
  asics: FarmAsicDoc[];
  totalProduction: number;
  totalEnergyCost: number;
}

async function runAdmin<T>(
  action: AdminAction,
  auth: AdminAuth,
  handler: () => Promise<T>
): Promise<T> {
  await assertIsAdmin(auth);
  await enforceAdminRateLimit(auth.uid, action);
  return handler();
}

async function applyDisasterToAllFarms(disaster: ActiveNaturalDisasterDoc): Promise<number> {
  const farmsSnap = await db.collection('farms').get();
  let batch = db.batch();
  let ops = 0;
  let updated = 0;

  for (const doc of farmsSnap.docs) {
    const farm = syncFarmEconomyFromConfig(doc.data() as FarmDoc);
    const asics = farm.asics.map((a) => ({ ...a }));
    applyDisasterStartEffects(disaster.type, asics as DisasterFarmAsic[], disaster);
    const totals = recalcFarmTotalsFromAsics(asics);
    batch.update(doc.ref, {
      asics,
      totalProduction: totals.totalProduction,
      totalEnergyCost: totals.totalEnergyCost,
      updatedAt: Date.now(),
    });
    ops += 1;
    updated += 1;
    if (ops >= 400) {
      await batch.commit();
      batch = db.batch();
      ops = 0;
    }
  }

  if (ops > 0) await batch.commit();
  return updated;
}

async function clearDisasterFromAllFarms(): Promise<number> {
  const farmsSnap = await db.collection('farms').get();
  let batch = db.batch();
  let ops = 0;
  let updated = 0;

  for (const doc of farmsSnap.docs) {
    const farm = doc.data() as FarmDoc;
    const asics = (farm.asics ?? []).map((a) => ({ ...a }));
    clearDisasterFlagsFromAsics(asics as DisasterFarmAsic[]);
    const totals = recalcFarmTotalsFromAsics(asics);
    batch.update(doc.ref, {
      asics,
      totalProduction: totals.totalProduction,
      totalEnergyCost: totals.totalEnergyCost,
      updatedAt: Date.now(),
    });
    ops += 1;
    updated += 1;
    if (ops >= 400) {
      await batch.commit();
      batch = db.batch();
      ops = 0;
    }
  }

  if (ops > 0) await batch.commit();
  return updated;
}

export const getNaturalDisasterAdmin = legacyOnCall(async (_data, auth) => {
  return runAdmin('getNaturalDisasterAdmin', auth, async () => {
    const snap = await DISASTER_CONFIG_REF().get();
    if (!snap.exists) {
      return { success: true, data: { active: null } };
    }
    const disaster = snap.data() as ActiveNaturalDisasterDoc;
    if (Date.now() >= disaster.endsAt) {
      return { success: true, data: { active: null, expired: disaster } };
    }
    return { success: true, data: { active: disaster } };
  });
});

export const adminTriggerNaturalDisaster = legacyOnCall(async (data, auth) => {
  return runAdmin('adminTriggerNaturalDisaster', auth, async () => {
    const type = String(data?.type ?? '').trim();
    if (!isNaturalDisasterType(type)) {
      throw new HttpsError('invalid-argument', 'Invalid disaster type');
    }

    const existing = await DISASTER_CONFIG_REF().get();
    if (existing.exists) {
      const current = existing.data() as ActiveNaturalDisasterDoc;
      if (Date.now() < current.endsAt) {
        throw new HttpsError('failed-precondition', 'A natural disaster is already active');
      }
    }

    const now = Date.now();
    const disaster: ActiveNaturalDisasterDoc = {
      type: type as NaturalDisasterType,
      startedAt: now,
      endsAt: now + DISASTER_DURATION_MS,
      triggeredBy: auth.uid,
      triggeredAt: now,
    };

    const farmsUpdated = await applyDisasterToAllFarms({ ...disaster });
    await DISASTER_CONFIG_REF().set(disaster);

    await db.collection('admin_logs').add({
      action: 'adminTriggerNaturalDisaster',
      adminUid: auth.uid,
      type,
      startedAt: disaster.startedAt,
      endsAt: disaster.endsAt,
      farmsUpdated,
      createdAt: now,
    });

    logger.info('adminTriggerNaturalDisaster', { type, farmsUpdated, adminUid: auth.uid });

    return {
      success: true,
      data: { disaster, farmsUpdated },
      message: 'Natural disaster activated',
    };
  });
});

export const adminClearNaturalDisaster = legacyOnCall(async (_data, auth) => {
  return runAdmin('adminClearNaturalDisaster', auth, async () => {
    const snap = await DISASTER_CONFIG_REF().get();
    if (!snap.exists) {
      return { success: true, data: { cleared: false }, message: 'No active disaster' };
    }

    const previous = snap.data() as ActiveNaturalDisasterDoc;
    const farmsUpdated = await clearDisasterFromAllFarms();
    await DISASTER_CONFIG_REF().delete();

    await db.collection('admin_logs').add({
      action: 'adminClearNaturalDisaster',
      adminUid: auth.uid,
      previousType: previous.type,
      farmsUpdated,
      createdAt: Date.now(),
    });

    return {
      success: true,
      data: { cleared: true, previous, farmsUpdated },
      message: 'Natural disaster cleared',
    };
  });
});
