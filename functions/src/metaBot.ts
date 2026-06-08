import { logger } from 'firebase-functions/logger';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { HttpsError, economyOnCall } from './callable';
import { assertBalance, assertFarmIntegrity, round2 } from './security';
import { MACHINE_CONFIGS } from './machines';
import { applyRepairPenalties, applyClaimWear, syncFarmEconomyFromConfig } from './asicEconomy';
import { REPAIR_CYCLE_MS } from './machineBalance';
import {
  applyEnergyPayment,
  applyEnergyShutdown,
  selectEnergyPaymentTargets,
  hasEnergyForClaim,
  resumeOfflinePause,
} from './energyCycle';
import {
  calcMetaBotDailyFee,
  META_BOT_PERMANENT_EXPIRY,
  ONE_DAY_MS,
} from './config/metaBot';
import { db } from './firebaseAdmin';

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

function recalcFarmTotalsFromAsics(asics: ASIC[]) {
  const active = asics.filter((a) => a.status === 'active');
  return {
    totalProduction: round2(active.reduce((s, a) => s + a.production, 0)),
    totalEnergyCost: round2(active.reduce((s, a) => s + a.energyCost, 0)),
  };
}

/** Máquinas que reclamará el bot tras reanudar + pagar energía */
function estimateClaimableRewards(asics: ASIC[], now: number): number {
  return round2(
    asics.reduce((sum, asic) => {
      const timeSinceLastClaim = now - asic.lastClaim;
      const canClaimAfterPrep =
        (asic.status === 'active' || asic.status === 'offline') &&
        !asic.disasterPaused &&
        timeSinceLastClaim >= ONE_DAY_MS;
      if (canClaimAfterPrep) {
        return sum + asic.production;
      }
      return sum;
    }, 0)
  );
}

function claimBotRewards(asics: ASIC[], now: number): { asics: ASIC[]; rewardsClaimed: number } {
  let rewardsClaimed = 0;
  const updated = asics.map((asic) => {
    const timeSinceLastClaim = now - asic.lastClaim;
    const energyPaidForClaim = hasEnergyForClaim(asic, now);
    if (
      asic.status === 'active' &&
      !asic.disasterPaused &&
      timeSinceLastClaim >= ONE_DAY_MS &&
      energyPaidForClaim
    ) {
      rewardsClaimed = round2(rewardsClaimed + asic.production);
      const next = { ...asic, lastClaim: now };
      applyClaimWear(next);
      return next;
    }
    return asic;
  });
  return { asics: updated, rewardsClaimed };
}

export interface MetaBotRunSummary {
  skipped: boolean;
  skipReason?: string;
  serviceFee?: number;
  rewardsClaimed?: number;
  resumed?: number;
  repaired?: number;
  energyPaid?: number;
  energyCost?: number;
}

function runBotActions(
  userData: User,
  farmData: Farm,
  now: number
): { user: User; farm: Farm; summary: MetaBotRunSummary } {
  const farm = syncFarmEconomyFromConfig(farmData);
  applyEnergyShutdown(farm.asics, now);

  const totals = recalcFarmTotalsFromAsics(farm.asics);
  farm.totalProduction = totals.totalProduction;
  farm.totalEnergyCost = totals.totalEnergyCost;

  const serviceFee = calcMetaBotDailyFee(farm.totalProduction);
  const claimablePreview = estimateClaimableRewards(farm.asics, now);
  if (serviceFee > 0 && round2(userData.balance + claimablePreview) < serviceFee) {
    return {
      user: userData,
      farm,
      summary: {
        skipped: true,
        skipReason: 'insufficient_balance_for_fee',
        serviceFee,
      },
    };
  }

  let balance = round2(userData.balance);
  let coupons = userData.coupons;

  const summary: MetaBotRunSummary = {
    skipped: false,
    serviceFee,
    rewardsClaimed: 0,
    resumed: 0,
    repaired: 0,
    energyPaid: 0,
    energyCost: 0,
  };

  // 1. Resume disaster-paused machines
  farm.asics = farm.asics.map((asic) => {
    if (!asic.disasterPaused || asic.durability < 5) return asic;
    const resumed = { ...asic, disasterPaused: false, status: 'active' as const };
    resumeOfflinePause(resumed, now);
    summary.resumed = (summary.resumed ?? 0) + 1;
    return resumed;
  });

  // 2. Repair maintenance machines (while balance allows)
  const maintenance = farm.asics.filter((a) => a.status === 'maintenance');
  for (const asic of maintenance) {
    const machineConfig = MACHINE_CONFIGS[asic.type];
    if (!machineConfig) continue;
    const repairCost = machineConfig.repairCost;
    if (balance < repairCost) break;
    balance = round2(balance - repairCost);
    const idx = farm.asics.findIndex((a) => a.id === asic.id);
    if (idx < 0) continue;
    const repaired = applyRepairPenalties({
      ...farm.asics[idx],
      status: 'active' as const,
      nextRepairDue: now + REPAIR_CYCLE_MS,
    });
    farm.asics[idx] = repaired;
    summary.repaired = (summary.repaired ?? 0) + 1;
  }

  // 3. Pay energy (coupons first, then balance) — before claim so offline machines reactivate
  const energyTargets = selectEnergyPaymentTargets(farm.asics, undefined, {
    includeOffline: true,
  });
  let totalEnergyCost = energyTargets.reduce((s, a) => s + a.energyCost, 0);
  totalEnergyCost = round2(totalEnergyCost);
  if (totalEnergyCost > 0) {
    let couponsUsed = 0;
    let balanceDeduction = totalEnergyCost;
    if (coupons > 0) {
      couponsUsed = Math.min(coupons, totalEnergyCost);
      balanceDeduction = round2(totalEnergyCost - couponsUsed);
    }
    if (balance >= balanceDeduction) {
      balance = round2(balance - balanceDeduction);
      coupons = round2(coupons - couponsUsed);
      for (const target of energyTargets) {
        const idx = farm.asics.findIndex((a) => a.id === target.id);
        if (idx < 0) continue;
        const next = { ...farm.asics[idx] };
        applyEnergyPayment(next, now);
        farm.asics[idx] = next;
      }
      summary.energyPaid = energyTargets.length;
      summary.energyCost = totalEnergyCost;
    }
  }

  // 4. Claim rewards (after energy — machines must be active with coverage)
  const claimResult = claimBotRewards(farm.asics, now);
  farm.asics = claimResult.asics;
  summary.rewardsClaimed = claimResult.rewardsClaimed;
  balance = round2(balance + summary.rewardsClaimed);

  balance = round2(balance - serviceFee);

  const finalTotals = recalcFarmTotalsFromAsics(farm.asics);
  farm.totalProduction = finalTotals.totalProduction;
  farm.totalEnergyCost = finalTotals.totalEnergyCost;
  farm.updatedAt = now;

  assertBalance(balance);

  return {
    user: {
      ...userData,
      balance,
      coupons,
      metaBotLastRunAt: now,
      updatedAt: now,
    },
    farm,
    summary,
  };
}

export async function runMetaBotForUser(uid: string): Promise<MetaBotRunSummary> {
  const now = Date.now();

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

    if (!summary.skipped) {
      transaction.update(userRef, {
        balance: user.balance,
        coupons: user.coupons,
        metaBotLastRunAt: user.metaBotLastRunAt,
        updatedAt: user.updatedAt,
      });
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

    return {
      success: true,
      message: summary.skipped ? 'Meta Bot already ran today' : 'Meta Bot completed daily run',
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
        if (!summary.skipped || summary.skipReason !== 'already_ran_today') {
          if (!summary.skipped) ran++;
        }
        if (!summary.skipped) {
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
