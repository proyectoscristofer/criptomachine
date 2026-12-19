import { logger } from 'firebase-functions/logger';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { HttpsError, economyOnCall } from './callable';
import { assertFarmIntegrity } from './security';
import { MACHINE_CONFIGS } from './machines';
import { syncFarmEconomyFromConfig } from './asicEconomy';
import {
  META_BOT_PERMANENT_EXPIRY,
  ONE_DAY_MS,
} from './config/metaBot';
import { db } from './firebaseAdmin';
import { hasActiveFarmWorker } from './farmJobs';
import { runFarmAutomationActions } from './farmAutomation';

interface ASIC {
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
  profitMultiplier?: number;
  totalEarned?: number;
}

interface User {
  uid: string;
  balance: number;
  coupons: number;
  metaBotExpiresAt?: number;
  metaBotLastRunAt?: number;
  metaBotEnabled?: boolean;
  updatedAt: number;
}

function isMetaBotEnabled(enabled: boolean | undefined): boolean {
  return enabled !== false;
}

interface Farm {
  uid: string;
  asics: ASIC[];
  totalProduction: number;
  totalEnergyCost: number;
  updatedAt: number;
}

export interface MetaBotRunSummary {
  skipped: boolean;
  skipReason?: string;
  serviceFee?: number;
  rewardsClaimed?: number;
  repaired?: number;
  repairCostTotal?: number;
  energyPaid?: number;
  energyCost?: number;
  couponsUsed?: number;
  cooldownAdvanced?: boolean;
}

function runBotActions(
  userData: User,
  farmData: Farm,
  now: number
): { user: User; farm: Farm; summary: MetaBotRunSummary } {
  const result = runFarmAutomationActions(
    {
      balance: userData.balance,
      coupons: userData.coupons,
      updatedAt: userData.updatedAt,
      metaBotLastRunAt: userData.metaBotLastRunAt,
    },
    farmData,
    now,
    { chargeServiceFee: true }
  );

  return {
    user: { ...userData, ...result.user },
    farm: result.farm as Farm,
    summary: result.summary,
  };
}

export async function runMetaBotForUser(uid: string): Promise<MetaBotRunSummary> {
  const now = Date.now();

  if (await hasActiveFarmWorker(uid)) {
    return { skipped: true, skipReason: 'farm_worker_active' };
  }

  return db.runTransaction(async (transaction) => {
    const userRef = db.collection('users').doc(uid);
    const farmRef = db.collection('farms').doc(uid);

    const [userSnap, farmSnap] = await Promise.all([
      transaction.get(userRef),
      transaction.get(farmRef),
    ]);

    if (!userSnap.exists || !farmSnap.exists) {
      return { skipped: true, skipReason: 'missing_documents' };
    }

    const userData = userSnap.data() as User;
    const expiresAt = userData.metaBotExpiresAt ?? 0;
    if (expiresAt <= now) {
      return { skipped: true, skipReason: 'not_active' };
    }

    if (!isMetaBotEnabled(userData.metaBotEnabled)) {
      return { skipped: true, skipReason: 'disabled' };
    }

    const lastRun = userData.metaBotLastRunAt ?? 0;
    if (now - lastRun < ONE_DAY_MS) {
      return { skipped: true, skipReason: 'already_ran_today' };
    }

    const farmData = syncFarmEconomyFromConfig(farmSnap.data() as Farm);
    assertFarmIntegrity(farmData.asics, MACHINE_CONFIGS);

    const { user, farm, summary } = runBotActions(userData, farmData, now);

    const shouldPersist =
      !summary.skipped ||
      (summary.energyPaid ?? 0) > 0 ||
      (summary.repaired ?? 0) > 0 ||
      user.balance !== userData.balance ||
      user.coupons !== userData.coupons;

    if (shouldPersist) {
      const userPatch: Record<string, unknown> = {
        balance: user.balance,
        coupons: user.coupons,
        updatedAt: user.updatedAt,
      };
      if (summary.cooldownAdvanced && user.metaBotLastRunAt != null) {
        userPatch.metaBotLastRunAt = user.metaBotLastRunAt;
      }
      transaction.update(userRef, userPatch);
      transaction.update(farmRef, {
        asics: farm.asics,
        totalProduction: farm.totalProduction,
        totalEnergyCost: farm.totalEnergyCost,
        updatedAt: farm.updatedAt,
      });
    }

    return summary;
  });
}

export const purchaseMetaBot = economyOnCall('purchaseMetaBot', async (_data, auth) => {
  try {
    if (!auth) {
      throw new HttpsError('unauthenticated', 'Must be authenticated');
    }

    const uid = auth.uid;

    const result = await db.runTransaction(async (transaction) => {
      const userRef = db.collection('users').doc(uid);
      const userSnap = await transaction.get(userRef);

      if (!userSnap.exists) {
        throw new HttpsError('not-found', 'User not found');
      }

      const userData = userSnap.data() as User;
      const now = Date.now();
      const currentExpiry = userData.metaBotExpiresAt ?? 0;

      if (currentExpiry >= META_BOT_PERMANENT_EXPIRY) {
        return {
          success: true,
          message: 'Meta Bot already active',
          data: {
            metaBotExpiresAt: currentExpiry,
            newBalance: userData.balance,
          },
        };
      }

      transaction.update(userRef, {
        metaBotExpiresAt: META_BOT_PERMANENT_EXPIRY,
        metaBotEnabled: true,
        updatedAt: now,
      });

      return {
        success: true,
        message: 'Meta Bot activated',
        data: {
          metaBotExpiresAt: META_BOT_PERMANENT_EXPIRY,
          metaBotEnabled: true,
          newBalance: userData.balance,
        },
      };
    });

    logger.info('purchaseMetaBot completed', { uid });

    if (result.success && result.message === 'Meta Bot activated') {
      try {
        const runSummary = await runMetaBotForUser(uid);
        if (!runSummary.skipped) {
          (result as { data?: Record<string, unknown> }).data = {
            ...result.data,
            metaBotRun: runSummary,
          };
        }
      } catch (runErr) {
        logger.warn('purchaseMetaBot initial run failed', { uid, runErr });
      }
    }

    return result;
  } catch (error: unknown) {
    logger.error('purchaseMetaBot error:', error);
    if (error instanceof HttpsError) throw error;
    throw new HttpsError('internal', error instanceof Error ? error.message : 'Unknown error');
  }
});

/** Client-triggered sync when 24 h elapsed — complements hourly scheduler */
export const syncMetaBot = economyOnCall('syncMetaBot', async (_data, auth) => {
  try {
    if (!auth) {
      throw new HttpsError('unauthenticated', 'Must be authenticated');
    }

    const summary = await runMetaBotForUser(auth.uid);

    if (summary.skipped && summary.skipReason === 'not_active') {
      throw new HttpsError('failed-precondition', 'Meta Bot is not active');
    }

    if (summary.skipped && summary.skipReason === 'disabled') {
      throw new HttpsError('failed-precondition', 'Meta Bot is disabled');
    }

    if (summary.skipped && summary.skipReason === 'nothing_to_claim') {
      return {
        success: true,
        message: 'Meta Bot: no hay acciones pendientes en la granja',
        data: { summary },
      };
    }

    const parts: string[] = [];
    if ((summary.repaired ?? 0) > 0) {
      parts.push(`repair ${summary.repaired} (${summary.repairCostTotal} MCM)`);
    }
    if ((summary.energyPaid ?? 0) > 0) {
      parts.push(`energy ${summary.energyCost} MCM (${summary.energyPaid} machines)`);
    }
    if ((summary.rewardsClaimed ?? 0) > 0) {
      parts.push(`claim ${summary.rewardsClaimed} MCM`);
    }
    const detail = parts.length ? parts.join(' · ') : 'completed';

    return {
      success: true,
      message: summary.skipped ? 'Meta Bot already ran today' : `Meta Bot: ${detail}`,
      data: { summary },
    };
  } catch (error: unknown) {
    logger.error('syncMetaBot error:', error);
    if (error instanceof HttpsError) throw error;
    throw new HttpsError('internal', error instanceof Error ? error.message : 'Unknown error');
  }
});

export const setMetaBotEnabled = economyOnCall(
  'setMetaBotEnabled',
  async (data: { enabled?: unknown }, auth) => {
    try {
      if (!auth) {
        throw new HttpsError('unauthenticated', 'Must be authenticated');
      }

      if (typeof data?.enabled !== 'boolean') {
        throw new HttpsError('invalid-argument', 'enabled must be a boolean');
      }

      const uid = auth.uid;
      const enabled = data.enabled;
      const now = Date.now();

      const result = await db.runTransaction(async (transaction) => {
        const userRef = db.collection('users').doc(uid);
        const userSnap = await transaction.get(userRef);

        if (!userSnap.exists) {
          throw new HttpsError('not-found', 'User not found');
        }

        const userData = userSnap.data() as User;
        const expiresAt = userData.metaBotExpiresAt ?? 0;
        if (expiresAt <= now) {
          throw new HttpsError('failed-precondition', 'Meta Bot is not purchased');
        }

        transaction.update(userRef, {
          metaBotEnabled: enabled,
          updatedAt: now,
        });

        return {
          success: true,
          message: enabled ? 'Meta Bot enabled' : 'Meta Bot disabled',
          data: { metaBotEnabled: enabled },
        };
      });

      logger.info('setMetaBotEnabled completed', { uid, enabled });
      return result;
    } catch (error: unknown) {
      logger.error('setMetaBotEnabled error:', error);
      if (error instanceof HttpsError) throw error;
      throw new HttpsError('internal', error instanceof Error ? error.message : 'Unknown error');
    }
  }
);

/** Hourly sweep: runs daily automation for users with active Meta Bot rental */
export const processMetaBot = onSchedule(
  {
    schedule: 'every 1 hours',
    region: 'us-central1',
  },
  async () => {
    const now = Date.now();
    const snap = await db
      .collection('users')
      .where('metaBotExpiresAt', '>', now)
      .get();

    let processed = 0;
    let ran = 0;

    for (const doc of snap.docs) {
      processed++;
      try {
        const summary = await runMetaBotForUser(doc.id);
        if (!summary.skipped) ran++;
        if (!summary.skipped || (summary.energyPaid ?? 0) > 0 || (summary.repaired ?? 0) > 0) {
          logger.info('processMetaBot ran for user', { uid: doc.id, summary });
        }
      } catch (err) {
        logger.error('processMetaBot failed for user', { uid: doc.id, err });
      }
    }

    if (ran > 0) {
      logger.info('processMetaBot batch completed', { processed, ran });
    }
  }
);
