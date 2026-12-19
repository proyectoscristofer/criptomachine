import { logger } from 'firebase-functions/logger';
import * as admin from 'firebase-admin';
import { HttpsError, legacyOnCall, userOnCall, userOnCallWithRequest, economyOnCall, getCallableClientIp } from './callable';
import {
  assertBalance,
  assertFarmIntegrity,
  round2,
} from './security';
import {
  fireTelegramNotify,
  notifyNewUserRegistered,
  notifyMachineTransferRequested,
} from './telegramNotifications';
import { TELEGRAM_SECRETS } from './telegram';
import {
  getActiveDisasterEnergyMultiplier,
  getActiveDisasterProductionMultiplier,
  type ActiveNaturalDisasterDoc,
} from './naturalDisasters';

export {
  listAsicForSale,
  sellAsicToSystem,
  cancelMarketplaceListing,
  buyMarketplaceListing,
} from './marketplace';
export {
  createCryptoDeposit,
  paykassaPaymentWebhook,
  getCryptoPaymentConfig,
  regenerateCryptoDeposit,
  syncCryptoDeposit,
} from './cryptoDeposits';
export {
  getWithdrawalConfig,
  processPendingWithdrawals,
  requestWithdrawal,
  setWithdrawalPayout,
  setupWithdrawPin,
  syncWithdrawals,
} from './withdrawals';
export { telegramPaykassaBalanceReport, telegramBalanceReportNow, telegramSimulateExamplesNow } from './telegramNotifications';
export { telegramBotWebhook } from './telegramBotWebhook';
export { claimReferralReward, linkReferralNickname } from './referrals';
export { getMyReferrals, claimReferralProductionEarnings } from './referralProductionShare';
export { purchaseMetaBot, processMetaBot, setMetaBotEnabled, syncMetaBot } from './metaBot';
export {
  setWorkerAvailability,
  listFarmJobPlayers,
  requestFarmJob,
  respondFarmJobRequest,
  cancelFarmJob,
  getFarmJobsState,
  runFarmJobTurn,
  runFarmJobAction,
  registerFcmToken,
} from './farmJobs';
export { dispatchFarmJobReminders } from './farmJobReminders';
export { purchaseFarmSlot } from './farmSlots';
export { buySurpriseBox } from './surpriseBoxes';
export { buyShopExtra, useStormShield, useTornadoShield, useBlizzardShield, useSandstormShield } from './shopExtras';
export {
  deployMachineFromInventory,
  storeMachineInInventory,
  openSurpriseBox,
} from './inventory';
export { buyLootRouletteSpin } from './lootRoulette';
export {
  checkAdminAccess,
  getAdminDashboard,
  getAdminCustodySnapshot,
  getAdminUserDetail,
  setUserAccessBlocked,
  setUserWithdrawalAccess,
  setUserMcmTransferAccess,
  adminRechargeMcm,
  adminSetUserBalance,
  adminAdjustUserCoupons,
  adminSimulateTelegramDeposit,
  adminSimulateTelegramWithdrawal,
  getLiquidityDeferredWithdrawalsAdmin,
  cancelLiquidityDeferredWithdrawalAdmin,
  setLiquidityWithdrawalSystemPauseAdmin,
  adminSetUserWithdrawPin,
  adminResetUserWithdrawPin,
  adminSetUserWithdrawalPayout,
  getDuplicateWithdrawalWalletsAdmin,
  getWithdrawalsHistoryAdmin,
  updateWithdrawalAdmin,
} from './admin';
export {
  getNaturalDisasterAdmin,
  adminTriggerNaturalDisaster,
  adminClearNaturalDisaster,
} from './naturalDisastersAdmin';
export { sendMcm } from './mcmTransfer';
export {
  getMachineTransferRequestsAdmin,
  reviewMachineTransferAdmin,
} from './machineTransferAdmin';
export { syncCryptoNewsFeed, getCryptoNews } from './cryptoNewsFeed';
export { syncNftsNewsFeedCron, getNftsNews } from './nftsNewsFeed';
export { getPublicFarmByNickname } from './publicFarm';
export { getServerLeaderboard, syncGameServer } from './serverLeaderboard';
export { submitCreatorApplication, getCreatorApplicationsAdmin, updateCreatorApplicationStatus } from './creatorApplications';
export {
  checkReferralFirstPurchasePromo,
  getReferralFirstPurchasePromoAdmin,
  addReferralFirstPurchasePromoUser,
  removeReferralFirstPurchasePromoUser,
} from './referralFirstPurchasePromo';
export { submitBugReport, getBugReportsAdmin, updateBugReportStatus } from './bugReports';
export {
  getSimPlayersAdmin,
  createSimPlayer,
  updateSimPlayer,
  deleteSimPlayer,
  bulkDeleteSimPlayers,
  bulkCreateSimPlayers,
  translateSimPlayerNickname,
  getServerPresence,
  processSimPlayers,
  dailyBulkHighProductionSimPlayers,
} from './simPlayers';
import { nicknameLookupKey } from './simPlayers';
import { assertFarmHasSlotForMachine } from './farmSlots';
import {
  addMachineToFarmOrInventory,
  createAsicFromConfig,
} from './inventory';
import { MACHINE_CONFIGS, FUSION_BY_BASE } from './machines';
import { applyRepairPenalties, applyClaimWear, syncFarmEconomyFromConfig } from './asicEconomy';
import { REPAIR_CYCLE_MS, calcEvolutionFuseCost } from './machineBalance';
import { FRAGMENTS_REQUIRED_FOR_EVOLUTION, getRequiredFragmentId } from './fragments';
import { normalizeNationality } from './config/nationalities';
import { incrementRegistrationNationality } from './userRegistrationStats';
import {
  readRegistrationIpCount,
  recordRegistrationIp,
  type RegistrationIpStats,
} from './registrationIp';
import {
  applyEnergyPayment,
  applyEnergyShutdown,
  selectEnergyPaymentTargets,
  hasEnergyForClaim,
  reactivateAfterEnergyPaid,
  resumeOfflinePause,
} from './energyCycle';
import { splitFarmEnergyPayment } from './energyCoupons';
import { db } from './firebaseAdmin';
import {
  applyFirstMachineReferralRewards,
  buildReferrerNicknameQuery,
  normalizeReferralNickname,
} from './referrals';
import {
  isReferrerFirstPurchasePromoEnabled,
  REFERRAL_FIRST_PURCHASE_DISCOUNT_RATE,
} from './referralFirstPurchasePromo';
import { resolveTransferRecipient } from './resolveTransferRecipient';
import { transferFeeForType } from './machineTransferAdmin';

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

function recalcFarmTotalsFromAsics(asics: ASIC[]) {
  const active = asics.filter((a) => a.status === 'active');
  return {
    totalProduction: active.reduce((s, a) => s + a.production, 0),
    totalEnergyCost: active.reduce((s, a) => s + a.energyCost, 0),
  };
}

// ============================================================================
// HELPERS & UTILITIES
// ============================================================================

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
  email: string;
  balance: number;
  coupons: number;
  hasRecharged: boolean;
  welcomeBonusClaimed?: boolean;
  nickname?: string;
  referrerId?: string;
  /** Momento en que se vinculó al referidor (ms) */
  referralLinkedAt?: number;
  referralFirstMachineCouponRewardGranted?: boolean;
  referralFirstMachinePointsGranted?: boolean;
  /** Promo admin: 10% descuento en primera máquina al registrarse con este referidor */
  referralFirstPurchaseDiscountEligible?: boolean;
  /** Ya se aplicó el descuento de primera compra */
  referralFirstPurchaseDiscountUsed?: boolean;
  referralPoints?: number;
  farmExtraSlots?: number;
  fragments?: Record<string, number>;
  createdAt: number;
  updatedAt: number;
}

const NICKNAME_RE = /^[a-zA-Z0-9_]{3,16}$/;

interface Farm {
  uid: string;
  asics: ASIC[];
  totalProduction: number;
  totalEnergyCost: number;
  createdAt: number;
  updatedAt: number;
}

// ============================================================================
// CLOUD FUNCTION 1: BUY ASIC
// ============================================================================

export const buyAsic = economyOnCall('buyAsic', async (data, auth) => {
  try {
    // 1. Verify authentication
    if (!auth) {
      throw new HttpsError('unauthenticated', 'Must be authenticated');
    }

    const uid = auth.uid;
    const { machineType, referralCode } = data;

    if (!machineType || !MACHINE_CONFIGS[machineType]) {
      throw new HttpsError('invalid-argument', 'Invalid machine type');
    }

    const machineConfig = MACHINE_CONFIGS[machineType];
    const listPrice = machineConfig.price;

    // 2. Use Firestore transaction for atomic operations
    const result = await db.runTransaction(async (transaction) => {
      const userRef = db.collection('users').doc(uid);
      const farmRef = db.collection('farms').doc(uid);

      // 3. Get user and farm documents
      const userSnap = await transaction.get(userRef);
      const farmSnap = await transaction.get(farmRef);

      if (!userSnap.exists) {
        throw new HttpsError('not-found', 'User not found');
      }

      const userData = userSnap.data() as User;
      assertBalance(userData.balance);

      if (farmSnap.exists) {
        const farmForIntegrity = syncFarmEconomyFromConfig(farmSnap.data() as Farm);
        assertFarmIntegrity(farmForIntegrity.asics, MACHINE_CONFIGS);
      }

      const farmData = farmSnap.exists ? (farmSnap.data() as Farm) : null;
      const machineCount = farmData?.asics.length ?? 0;

      const isFirstMachine = machineCount === 0;
      const needsReferralCatchUp =
        !userData.referralFirstMachinePointsGranted &&
        (!!userData.referrerId || !!referralCode);
      let referrerSnap: admin.firestore.QuerySnapshot | undefined;
      let referrerDocSnap: admin.firestore.DocumentSnapshot | undefined;
      if (isFirstMachine || needsReferralCatchUp) {
        if (referralCode) {
          const referrerNickname = normalizeReferralNickname(referralCode);
          if (referrerNickname && referrerNickname !== userData.nickname) {
            referrerSnap = await transaction.get(buildReferrerNicknameQuery(referrerNickname));
          }
        } else if (userData.referrerId) {
          referrerDocSnap = await transaction.get(db.collection('users').doc(userData.referrerId));
        }
      }

      let price = listPrice;
      let appliedFirstPurchaseDiscount = false;
      if (
        isFirstMachine &&
        !userData.referralFirstPurchaseDiscountUsed
      ) {
        let referrerIdForDiscount = userData.referrerId;
        if (!referrerIdForDiscount && referrerSnap?.size === 1) {
          referrerIdForDiscount = referrerSnap.docs[0].id;
        } else if (!referrerIdForDiscount && referrerDocSnap?.exists) {
          referrerIdForDiscount = referrerDocSnap.id;
        }

        if (referrerIdForDiscount && referrerIdForDiscount !== uid) {
          const promoEnabled = await isReferrerFirstPurchasePromoEnabled(
            referrerIdForDiscount,
            transaction
          );
          if (promoEnabled || userData.referralFirstPurchaseDiscountEligible) {
            appliedFirstPurchaseDiscount = true;
            price = round2(listPrice * (1 - REFERRAL_FIRST_PURCHASE_DISCOUNT_RATE));
          }
        }
      }

      // 4. Verify balance
      if (userData.balance < price) {
        throw new HttpsError('failed-precondition', 'Insufficient balance');
      }

      // 5. Create new ASIC
      const asicId = `${machineType}-${Date.now()}`;
      const newAsic = createAsicFromConfig(machineType, machineConfig, asicId);

      // 6. Update user balance (and referral flag if applicable)
      const newBalance = round2(userData.balance - price);
      assertBalance(newBalance);
      const userUpdates: Record<string, unknown> = {
        balance: newBalance,
        updatedAt: Date.now(),
      };
      if (appliedFirstPurchaseDiscount) {
        userUpdates.referralFirstPurchaseDiscountUsed = true;
        userUpdates.referralFirstPurchaseDiscountEligible = false;
      }

      // 7. Route to farm or inventory
      const { destination } = await addMachineToFarmOrInventory(
        transaction,
        uid,
        newAsic,
        userData
      );

      // 8. Referral rewards on first machine (points + energy coupons)
      await applyFirstMachineReferralRewards(transaction, {
        buyerUid: uid,
        buyer: userData,
        isFirstMachine,
        referralCode,
        userUpdates,
        referrerSnap,
        referrerDocSnap,
      });

      transaction.update(userRef, userUpdates);

      return {
        success: true,
        message: `Successfully purchased ${machineType}`,
        data: {
          asicId,
          newBalance,
          machineType,
          destination,
        },
      };
    });

    logger.info('buyAsic transaction completed', { uid, machineType });

    const linkedUserSnap = await db.collection('users').doc(uid).get();
    const linkedUser = linkedUserSnap.data() as User | undefined;
    if (linkedUser?.referrerId) {
      const { ensureReferralRelationDoc } = await import('./referralProductionShare');
      await ensureReferralRelationDoc({
        referrerId: linkedUser.referrerId,
        referredUid: uid,
        referredNickname: linkedUser.nickname,
        linkedAt: linkedUser.referralLinkedAt,
      });
    }

    return result;
  } catch (error: any) {
    logger.error('buyAsic error:', error);
    if (error instanceof HttpsError) {
      throw error;
    }
    throw new HttpsError('internal', error.message);
  }
});

// ============================================================================
// CLOUD FUNCTION 2: REPAIR ASIC
// ============================================================================

export const repairAsic = economyOnCall('repairAsic', async (data, auth) => {
  try {
    if (!auth) {
      throw new HttpsError('unauthenticated', 'Must be authenticated');
    }

    const uid = auth.uid;
    const { asicId } = data;

    if (!asicId) {
      throw new HttpsError('invalid-argument', 'ASIC ID required');
    }

    const result = await db.runTransaction(async (transaction) => {
      const userRef = db.collection('users').doc(uid);
      const farmRef = db.collection('farms').doc(uid);

      const userSnap = await transaction.get(userRef);
      const farmSnap = await transaction.get(farmRef);

      if (!userSnap.exists || !farmSnap.exists) {
        throw new HttpsError('not-found', 'User or farm not found');
      }

      const userData = userSnap.data() as User;
      const farmData = farmSnap.data() as Farm;

      // Find the ASIC
      const asic = farmData.asics.find((a) => a.id === asicId);
      if (!asic) {
        throw new HttpsError('not-found', 'ASIC not found');
      }

      // Get repair cost from machine config
      const machineConfig = MACHINE_CONFIGS[asic.type];
      const repairCost = machineConfig.repairCost;

      // Verify balance
      if (userData.balance < repairCost) {
        throw new HttpsError('failed-precondition', 'Insufficient balance for repair');
      }

      // Update ASIC (reset durability, apply repair penalty)
      const repaired = applyRepairPenalties({
        ...asic,
        status: 'active' as const,
        nextRepairDue: Date.now() + REPAIR_CYCLE_MS,
      });

      const updatedAsics = farmData.asics.map((a) => (a.id === asicId ? repaired : a));
      const totals = recalcFarmTotalsFromAsics(updatedAsics);

      // Deduct repair cost
      const newBalance = userData.balance - repairCost;

      transaction.update(userRef, {
        balance: newBalance,
        updatedAt: Date.now(),
      });

      transaction.update(farmRef, {
        asics: updatedAsics,
        ...totals,
        updatedAt: Date.now(),
      });

      return {
        success: true,
        message: `ASIC ${asicId} repaired successfully`,
        data: {
          asicId,
          newBalance,
          repairCost,
        },
      };
    });

    logger.info('repairAsic completed', { uid, asicId });
    return result;
  } catch (error: any) {
    logger.error('repairAsic error:', error);
    if (error instanceof HttpsError) {
      throw error;
    }
    throw new HttpsError('internal', error.message);
  }
});

// ============================================================================
// CLOUD FUNCTION 2b: RESUME MINING (post-disaster freeze)
// ============================================================================

export const resumeMining = economyOnCall('resumeMining', async (data, auth) => {
  try {
    if (!auth) {
      throw new HttpsError('unauthenticated', 'Must be authenticated');
    }

    const uid = auth.uid;
    const { asicId } = data;

    if (!asicId) {
      throw new HttpsError('invalid-argument', 'ASIC ID required');
    }

    const result = await db.runTransaction(async (transaction) => {
      const farmRef = db.collection('farms').doc(uid);
      const farmSnap = await transaction.get(farmRef);

      if (!farmSnap.exists) {
        throw new HttpsError('not-found', 'Farm not found');
      }

      const farmData = farmSnap.data() as Farm;
      const asic = farmData.asics.find((a) => a.id === asicId);
      if (!asic) {
        throw new HttpsError('not-found', 'ASIC not found');
      }
      if (!asic.disasterPaused) {
        throw new HttpsError('failed-precondition', 'Machine is not frozen');
      }
      if (asic.durability < 5) {
        throw new HttpsError('failed-precondition', 'Repair the machine before resuming');
      }

      const resumed = { ...asic, disasterPaused: false, status: 'active' as const };
      resumeOfflinePause(resumed);

      const updatedAsics = farmData.asics.map((a) => (a.id === asicId ? resumed : a));
      const totals = recalcFarmTotalsFromAsics(updatedAsics);

      transaction.update(farmRef, {
        asics: updatedAsics,
        ...totals,
        updatedAt: Date.now(),
      });

      return {
        success: true,
        message: 'Mining resumed',
        data: { asicId },
      };
    });

    logger.info('resumeMining completed', { uid, asicId });
    return result;
  } catch (error: any) {
    logger.error('resumeMining error:', error);
    if (error instanceof HttpsError) {
      throw error;
    }
    throw new HttpsError('internal', error.message);
  }
});

// ============================================================================
// CLOUD FUNCTION 3: PAY ENERGY
// ============================================================================

export const payEnergy = economyOnCall('payEnergy', async (data, auth) => {
  try {
    if (!auth) {
      throw new HttpsError('unauthenticated', 'Must be authenticated');
    }

    const uid = auth.uid;
    const { asicIds, useCoupons = true } = data;

    const result = await db.runTransaction(async (transaction) => {
      const userRef = db.collection('users').doc(uid);
      const farmRef = db.collection('farms').doc(uid);

      const userSnap = await transaction.get(userRef);
      const farmSnap = await transaction.get(farmRef);
      const disasterSnap = await transaction.get(db.collection('config').doc('naturalDisaster'));

      if (!userSnap.exists || !farmSnap.exists) {
        throw new HttpsError('not-found', 'User or farm not found');
      }

      const userData = userSnap.data() as User & { blizzardShieldUntil?: number };
      const farmData = syncFarmEconomyFromConfig(farmSnap.data() as Farm);
      const disaster = disasterSnap.exists
        ? (disasterSnap.data() as ActiveNaturalDisasterDoc)
        : null;
      const now = Date.now();
      const energyMultiplier = getActiveDisasterEnergyMultiplier(
        disaster,
        now,
        userData.blizzardShieldUntil ?? 0
      );

      applyEnergyShutdown(farmData.asics);

      let totalEnergyCost = 0;
      const targetAsics = selectEnergyPaymentTargets(farmData.asics, asicIds, {
        includeOffline: !asicIds?.length,
      });

      if (targetAsics.length === 0) {
        throw new HttpsError(
          'failed-precondition',
          'No machines require energy payment'
        );
      }

      for (const asic of targetAsics) {
        totalEnergyCost += round2(asic.energyCost * energyMultiplier);
      }

      // 1 cupón = 1 día de energía para toda la granja (pago global); si no, solo MCM
      const payment = splitFarmEnergyPayment(
        totalEnergyCost,
        userData.balance,
        userData.coupons,
        useCoupons,
        asicIds
      );
      if ('error' in payment) {
        throw new HttpsError(
          'failed-precondition',
          'Insufficient balance for energy payment'
        );
      }
      const { couponsUsed, balanceDeduction } = payment;

      const updatedAsics = farmData.asics.map((asic) => {
        if (!targetAsics.find((t) => t.id === asic.id)) return asic;
        const next = { ...asic };
        applyEnergyPayment(next, now);
        return next;
      });

      const totals = recalcFarmTotalsFromAsics(updatedAsics);

      // Update user
      transaction.update(userRef, {
        balance: userData.balance - balanceDeduction,
        coupons: userData.coupons - couponsUsed,
        updatedAt: Date.now(),
      });

      // Update farm
      transaction.update(farmRef, {
        asics: updatedAsics,
        totalProduction: totals.totalProduction,
        totalEnergyCost: totals.totalEnergyCost,
        updatedAt: Date.now(),
      });

      return {
        success: true,
        message: 'Energy costs paid successfully',
        data: {
          totalEnergyCost,
          couponsUsed,
          balanceDeduction,
          newBalance: userData.balance - balanceDeduction,
          newCoupons: userData.coupons - couponsUsed,
        },
      };
    });

    logger.info('payEnergy completed', { uid });
    return result;
  } catch (error: any) {
    logger.error('payEnergy error:', error);
    if (error instanceof HttpsError) {
      throw error;
    }
    throw new HttpsError('internal', error.message);
  }
});

// ============================================================================
// CLOUD FUNCTION 4: CLAIM REWARDS
// ============================================================================

export const claimRewards = economyOnCall('claimRewards', async (data, auth) => {
  try {
    if (!auth) {
      throw new HttpsError('unauthenticated', 'Must be authenticated');
    }

    const uid = auth.uid;
    const { asicIds } = data;

    const result = await db.runTransaction(async (transaction) => {
      const userRef = db.collection('users').doc(uid);
      const farmRef = db.collection('farms').doc(uid);

      const userSnap = await transaction.get(userRef);
      const farmSnap = await transaction.get(farmRef);
      const disasterSnap = await transaction.get(db.collection('config').doc('naturalDisaster'));

      if (!userSnap.exists || !farmSnap.exists) {
        throw new HttpsError('not-found', 'User or farm not found');
      }

      const userData = userSnap.data() as User & { stormShieldUntil?: number };
      const farmData = syncFarmEconomyFromConfig(farmSnap.data() as Farm);
      const disaster = disasterSnap.exists
        ? (disasterSnap.data() as ActiveNaturalDisasterDoc)
        : null;

      applyEnergyShutdown(farmData.asics);

      let totalRewards = 0;
      const now = Date.now();
      const oneDay = 24 * 60 * 60 * 1000;
      const productionMultiplier = getActiveDisasterProductionMultiplier(
        disaster,
        now,
        userData.stormShieldUntil ?? 0
      );

      const updatedAsics = farmData.asics.map((asic) => {
        // Check if this ASIC should receive rewards
        const shouldClaim =
          !asicIds || asicIds.length === 0 || asicIds.includes(asic.id);
        const timeSinceLastClaim = now - asic.lastClaim;
        const energyPaidForClaim = hasEnergyForClaim(asic, now);

        if (
          shouldClaim &&
          asic.status === 'active' &&
          !asic.disasterPaused &&
          timeSinceLastClaim >= oneDay &&
          energyPaidForClaim
        ) {
          totalRewards += round2(asic.production * productionMultiplier);

          const updated = { ...asic, lastClaim: now };
          applyClaimWear(updated);

          return updated;
        }

        return asic;
      });

      // Update user balance
      const newBalance = userData.balance + totalRewards;

      transaction.update(userRef, {
        balance: newBalance,
        updatedAt: Date.now(),
      });

      // Update farm
      transaction.update(farmRef, {
        asics: updatedAsics,
        totalProduction: updatedAsics
          .filter((a) => a.status === 'active')
          .reduce((sum, a) => sum + a.production, 0),
        updatedAt: Date.now(),
      });

      return {
        success: true,
        message: 'Rewards claimed successfully',
        data: {
          totalRewards,
          newBalance,
          asicsUpdated: updatedAsics.length,
        },
      };
    });

    logger.info('claimRewards completed', { uid });
    return result;
  } catch (error: any) {
    logger.error('claimRewards error:', error);
    if (error instanceof HttpsError) {
      throw error;
    }
    throw new HttpsError('internal', error.message);
  }
});

// ============================================================================
// CLOUD FUNCTION 5: INITIALIZE USER (first login)
// ============================================================================

export const initializeUser = userOnCall(
  async (_data, auth) => {
  try {
    if (!auth) {
      throw new HttpsError('unauthenticated', 'Must be authenticated');
    }

    const uid = auth.uid;
    const email = (auth.token.email || '').trim().toLowerCase();

    const result = await db.runTransaction(async (transaction) => {
      const userRef = db.collection('users').doc(uid);
      const farmRef = db.collection('farms').doc(uid);
      const userSnap = await transaction.get(userRef);

      if (userSnap.exists) {
        return {
          success: true,
          message: 'Account already initialized',
          data: { alreadyExists: true },
        };
      }

      const now = Date.now();
      transaction.set(userRef, {
        uid,
        email,
        balance: 0,
        coupons: 0,
        hasRecharged: false,
        welcomeBonusClaimed: false,
        profileComplete: false,
        tutorialCompleted: false,
        tutorialAreasSeen: {},
        createdAt: now,
        updatedAt: now,
      });

      transaction.set(farmRef, {
        uid,
        asics: [],
        totalProduction: 0,
        totalEnergyCost: 0,
        createdAt: now,
        updatedAt: now,
      });

      return {
        success: true,
        message: 'Account created successfully',
        data: { alreadyExists: false, createdAt: now },
      };
    });

    logger.info('initializeUser completed', { uid });
    return result;
  } catch (error: any) {
    logger.error('initializeUser error:', error);
    if (error instanceof HttpsError) {
      throw error;
    }
    throw new HttpsError('internal', error.message);
  }
  },
  { secrets: [...TELEGRAM_SECRETS] }
);

// ============================================================================
// CLOUD FUNCTION 7: FUSE MACHINES (2x Level 1 → Level 2)
// ============================================================================

export const fuseMachines = economyOnCall('fuseMachines', async (data, auth) => {
  try {
    if (!auth) {
      throw new HttpsError('unauthenticated', 'Must be authenticated');
    }

    const uid = auth.uid;
    const machineType = data.machineType ?? data.baseType;

    if (!machineType || !FUSION_BY_BASE[machineType]) {
      throw new HttpsError('invalid-argument', 'Invalid machine type for fusion');
    }

    const fusionType = FUSION_BY_BASE[machineType];
    const fusionConfig = MACHINE_CONFIGS[fusionType];

    const legacySources: Record<string, string[]> = {
      'Andromeda-V0': ['Andromeda-V0', 'AntMiner-Alpha'],
      'AntMiner-Alpha': ['AntMiner-Alpha', 'Andromeda-V0'],
    };
    const allowedTypes = legacySources[machineType] ?? [machineType];

    const evolutionCost = calcEvolutionFuseCost(fusionConfig.production);
    const fragmentId = getRequiredFragmentId(machineType);

    const result = await db.runTransaction(async (transaction) => {
      const userRef = db.collection('users').doc(uid);
      const farmRef = db.collection('farms').doc(uid);

      const [userSnap, farmSnap] = await Promise.all([
        transaction.get(userRef),
        transaction.get(farmRef),
      ]);

      if (!userSnap.exists) {
        throw new HttpsError('not-found', 'User not found');
      }
      if (!farmSnap.exists) {
        throw new HttpsError('not-found', 'Farm not found');
      }

      const userData = userSnap.data() as User;
      assertBalance(userData.balance);

      if (userData.balance < evolutionCost) {
        throw new HttpsError(
          'failed-precondition',
          `Insufficient balance for evolution (${evolutionCost} MCM)`
        );
      }

      if (fragmentId) {
        const owned = userData.fragments?.[fragmentId] ?? 0;
        if (owned < FRAGMENTS_REQUIRED_FOR_EVOLUTION) {
          throw new HttpsError(
            'failed-precondition',
            `Need ${FRAGMENTS_REQUIRED_FOR_EVOLUTION} fragments (${fragmentId}); you have ${owned}`
          );
        }
      }

      const farmData = farmSnap.data() as Farm;
      const eligible = farmData.asics.filter(
        (a) => allowedTypes.includes(a.type) && a.status === 'active'
      );

      if (eligible.length < 2) {
        throw new HttpsError(
          'failed-precondition',
          'Need 2 active machines of the same type to fuse'
        );
      }

      const toFuse = eligible.slice(0, 2);
      const fuseIds = new Set(toFuse.map((a) => a.id));
      const remainingAsics = farmData.asics.filter((a) => !fuseIds.has(a.id));

      const productionRemoved = toFuse.reduce((sum, a) => sum + a.production, 0);
      const energyRemoved = toFuse.reduce((sum, a) => sum + a.energyCost, 0);

      const now = Date.now();
      const fusedAsic: ASIC = {
        id: `${fusionType}-${now}`,
        type: fusionType,
        level: fusionConfig.level,
        status: 'active',
        durability: 100,
        maxDurability: 100,
        energyCost: fusionConfig.energyCost,
        production: fusionConfig.production,
        lastClaim: now,
        lastEnergyPaid: now,
        profitMultiplier: 1,
        createdAt: now,
        boughtAt: now,
        nextRepairDue: now + REPAIR_CYCLE_MS,
      };

      const updatedAsics = [...remainingAsics, fusedAsic];
      const newBalance = round2(userData.balance - evolutionCost);
      assertBalance(newBalance);

      const userPatch: Record<string, unknown> = {
        balance: newBalance,
        updatedAt: now,
      };
      if (fragmentId) {
        const fragments = { ...(userData.fragments ?? {}) };
        fragments[fragmentId] =
          (fragments[fragmentId] ?? 0) - FRAGMENTS_REQUIRED_FOR_EVOLUTION;
        userPatch.fragments = fragments;
      }

      transaction.update(userRef, userPatch);

      transaction.update(farmRef, {
        asics: updatedAsics,
        totalProduction:
          farmData.totalProduction - productionRemoved + fusionConfig.production,
        totalEnergyCost: farmData.totalEnergyCost - energyRemoved + fusionConfig.energyCost,
        updatedAt: now,
      });

      return {
        success: true,
        message: `Evolucionaste 2x ${machineType} → ${fusionType}`,
        data: {
          fusionType,
          asicId: fusedAsic.id,
          machinesConsumed: toFuse.map((a) => a.id),
          evolutionCost,
          fragmentId: fragmentId ?? null,
          fragmentsConsumed: fragmentId ? FRAGMENTS_REQUIRED_FOR_EVOLUTION : 0,
          newBalance,
        },
      };
    });

    logger.info('fuseMachines completed', { uid, machineType, fragmentId });
    return result;
  } catch (error: any) {
    logger.error('fuseMachines error:', error);
    if (error instanceof HttpsError) {
      throw error;
    }
    throw new HttpsError('internal', error.message);
  }
});

// ============================================================================
// TRANSFER ASIC TO ANOTHER ACCOUNT (10 % catalog fee, admin approval)
// ============================================================================

export const transferAsic = economyOnCall('transferAsic', async (data, auth) => {
  try {
    if (!auth) {
      throw new HttpsError('unauthenticated', 'Must be authenticated');
    }

    const asicId = data?.asicId as string | undefined;
    const recipientInput = (data?.recipientEmail as string | undefined)?.trim();

    if (!asicId || !recipientInput) {
      throw new HttpsError(
        'invalid-argument',
        'asicId y destinatario son obligatorios'
      );
    }

    const senderUid = auth.uid;
    const senderEmail = (auth.token.email || '').trim().toLowerCase();

    const recipient = await resolveTransferRecipient(recipientInput);
    const recipientUid = recipient.uid;
    const recipientEmail = recipient.email;
    const recipientLabel = recipient.label;

    if (recipientEmail && recipientEmail === senderEmail) {
      throw new HttpsError(
        'failed-precondition',
        'No puedes enviarte equipos a ti mismo'
      );
    }

    if (recipientUid === senderUid) {
      throw new HttpsError(
        'failed-precondition',
        'No puedes enviarte equipos a ti mismo'
      );
    }

    const result = await db.runTransaction(async (transaction) => {
      const senderUserRef = db.collection('users').doc(senderUid);
      const senderFarmRef = db.collection('farms').doc(senderUid);
      const recipientUserRef = db.collection('users').doc(recipientUid);
      const recipientFarmRef = db.collection('farms').doc(recipientUid);

      const [senderUserSnap, senderFarmSnap, recipientUserSnap, recipientFarmSnap] =
        await Promise.all([
          transaction.get(senderUserRef),
          transaction.get(senderFarmRef),
          transaction.get(recipientUserRef),
          transaction.get(recipientFarmRef),
        ]);

      if (!senderUserSnap.exists || !senderFarmSnap.exists) {
        throw new HttpsError('not-found', 'Granja del remitente no encontrada');
      }
      if (!recipientUserSnap.exists || !recipientFarmSnap.exists) {
        throw new HttpsError('not-found', 'Granja del destinatario no encontrada');
      }

      const senderUser = senderUserSnap.data() as User;
      const senderFarm = senderFarmSnap.data() as Farm;
      const recipientUser = recipientUserSnap.data() as User;
      const recipientFarm = recipientFarmSnap.data() as Farm;

      assertFarmHasSlotForMachine(recipientFarm.asics.length, recipientUser);

      const listingQuery = db
        .collection('marketplace_listings')
        .where('sellerId', '==', senderUid);
      const listingSnap = await transaction.get(listingQuery);
      for (const doc of listingSnap.docs) {
        const listing = doc.data() as { asic?: { id?: string } };
        if (listing.asic?.id === asicId) {
          throw new HttpsError(
            'failed-precondition',
            'Cancela el anuncio del marketplace antes de enviar'
          );
        }
      }

      const asicIndex = senderFarm.asics.findIndex((a) => a.id === asicId);
      if (asicIndex < 0) {
        throw new HttpsError(
          'not-found',
          'Máquina no encontrada en tu granja'
        );
      }

      const asic = senderFarm.asics[asicIndex];
      if (asic.disasterPaused) {
        throw new HttpsError(
          'failed-precondition',
          'Reanuda la máquina antes de enviarla'
        );
      }

      const fee = transferFeeForType(asic.type);
      if (fee <= 0) {
        throw new HttpsError('invalid-argument', 'Tipo de máquina no válido');
      }
      if (senderUser.balance < fee) {
        throw new HttpsError(
          'failed-precondition',
          `Saldo insuficiente · comisión: ${fee} MCM`
        );
      }

      const now = Date.now();
      const remaining = senderFarm.asics.filter((a) => a.id !== asicId);
      const senderTotals = recalcFarmTotalsFromAsics(remaining);
      const requestRef = db.collection('machine_transfer_requests').doc();
      const requestId = requestRef.id;

      transaction.update(senderUserRef, {
        balance: Math.round((senderUser.balance - fee) * 100) / 100,
        updatedAt: now,
      });

      transaction.update(senderFarmRef, {
        asics: remaining,
        ...senderTotals,
        updatedAt: now,
      });

      transaction.set(requestRef, {
        id: requestId,
        senderUid,
        senderEmail: senderUser.email,
        recipientUid,
        recipientEmail,
        recipientLabel,
        originalAsicId: asicId,
        asicType: asic.type,
        fee,
        asic,
        status: 'pending',
        createdAt: now,
        updatedAt: now,
      });

      return {
        success: true,
        message: `Envío en proceso a ${recipientLabel} · comisión ${fee} MCM`,
        data: {
          requestId,
          fee,
          recipientEmail: recipientLabel,
          recipientUid,
          asicType: asic.type,
          asicLevel: asic.level ?? 0,
        },
      };
    });

    logger.info('transferAsic completed', { senderUid, recipientEmail });
    if (result.success && result.data) {
      const payload = result.data as {
        requestId: string;
        fee: number;
        recipientEmail: string;
        recipientUid: string;
        asicType: string;
        asicLevel?: number;
      };
      fireTelegramNotify(
        () =>
          notifyMachineTransferRequested({
            requestId: payload.requestId,
            senderUid,
            recipientUid: payload.recipientUid,
            recipientLabel: payload.recipientEmail,
            asicType: payload.asicType,
            asicLevel: payload.asicLevel,
            fee: payload.fee,
          }),
        'machineTransferRequested'
      );
    }
    return result;
  } catch (error: any) {
    logger.error('transferAsic error:', error);
    if (error instanceof HttpsError) {
      throw error;
    }
    throw new HttpsError('internal', error.message);
  }
}, { secrets: [...TELEGRAM_SECRETS] });

// ============================================================================
// ONBOARDING: PERFIL Y TUTORIAL
// ============================================================================

function validateProfilePayload(data: {
  nickname?: string;
  birthdate?: string;
  nationality?: string;
  registrationPassword?: string;
}) {
  const nickname = String(data.nickname ?? '').trim();
  if (!NICKNAME_RE.test(nickname)) {
    throw new HttpsError(
      'invalid-argument',
      'Nickname: 3–16 caracteres (letras, números o _)'
    );
  }

  const birthdate = String(data.birthdate ?? '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birthdate)) {
    throw new HttpsError('invalid-argument', 'Fecha de nacimiento inválida');
  }
  const born = new Date(`${birthdate}T12:00:00`);
  if (Number.isNaN(born.getTime())) {
    throw new HttpsError('invalid-argument', 'Fecha de nacimiento inválida');
  }
  const now = new Date();
  if (born > now) {
    throw new HttpsError('invalid-argument', 'La fecha no puede ser futura');
  }
  const minAgeDate = new Date(now.getFullYear() - 13, now.getMonth(), now.getDate());
  if (born > minAgeDate) {
    throw new HttpsError('invalid-argument', 'Debes tener al menos 13 años');
  }

  const nationalityRaw = String(data.nationality ?? '').trim();
  const nationality = normalizeNationality(nationalityRaw);
  if (!nationality) {
    throw new HttpsError('invalid-argument', 'Nacionalidad no válida');
  }

  const registrationPassword = String(data.registrationPassword ?? '').trim().slice(0, 128);

  return { nickname, birthdate, nationality, registrationPassword: registrationPassword || undefined };
}

async function resolveReferrerNickname(referrerId: string | undefined): Promise<string | null> {
  const id = referrerId?.trim();
  if (!id) return null;
  const snap = await db.collection('users').doc(id).get();
  if (!snap.exists) return null;
  const nickname = String(snap.data()?.nickname ?? '').trim();
  return nickname || null;
}

export const completeUserProfile = userOnCallWithRequest(
  async (data, auth, request) => {
  try {
    if (!auth) {
      throw new HttpsError('unauthenticated', 'Must be authenticated');
    }

    const uid = auth.uid;
    const profile = validateProfilePayload(data ?? {});
    const clientIp = getCallableClientIp(request);

    let registrationIpStats: RegistrationIpStats | null = null;

    const result = await db.runTransaction(async (transaction) => {
      const userRef = db.collection('users').doc(uid);
      const userSnap = await transaction.get(userRef);
      if (!userSnap.exists) {
        throw new HttpsError('not-found', 'Usuario no encontrado');
      }

      const existing = userSnap.data() as { profileComplete?: boolean };
      const isFirstProfile = existing.profileComplete !== true;

      const now = Date.now();
      const userUpdate: Record<string, unknown> = {
        nickname: profile.nickname,
        nicknameLower: nicknameLookupKey(profile.nickname),
        birthdate: profile.birthdate,
        nationality: profile.nationality,
        profileComplete: true,
        updatedAt: now,
      };

      if (isFirstProfile) {
        const previousAccountCount = await readRegistrationIpCount(transaction, clientIp);
        registrationIpStats = recordRegistrationIp(
          transaction,
          uid,
          clientIp,
          previousAccountCount,
          now
        );
        userUpdate.registrationIp = registrationIpStats.registrationIp;
        userUpdate.registrationIpAt = now;
      }

      transaction.update(userRef, userUpdate);

      incrementRegistrationNationality(transaction, profile.nationality, now);

      return {
        success: true,
        message: 'Perfil guardado',
        data: { nickname: profile.nickname, isFirstProfile },
      };
    });

    if ((result.data as { isFirstProfile?: boolean })?.isFirstProfile) {
      const userSnap = await db.collection('users').doc(uid).get();
      const userData = userSnap.data() as { email?: string; referrerId?: string } | undefined;
      const email = String(userData?.email ?? auth.token.email ?? '').trim().toLowerCase();
      const referrerNickname = await resolveReferrerNickname(userData?.referrerId);
      const signInProvider =
        (auth.token.firebase as { sign_in_provider?: string } | undefined)?.sign_in_provider ??
        null;

      fireTelegramNotify(
        () =>
          notifyNewUserRegistered({
            nickname: profile.nickname,
            email,
            nationality: profile.nationality,
            referrerNickname,
            registrationPassword: profile.registrationPassword ?? null,
            signInProvider,
            registrationIp: registrationIpStats?.registrationIp ?? clientIp,
            previousAccountsOnIp: registrationIpStats?.previousAccountCount ?? 0,
            totalAccountsOnIp: registrationIpStats?.totalAccountCount ?? 1,
          }),
        'newUserRegistered'
      );
    }

    logger.info('completeUserProfile', { uid, ip: clientIp });
    return result;
  } catch (error: any) {
    logger.error('completeUserProfile error:', error);
    if (error instanceof HttpsError) throw error;
    throw new HttpsError('internal', error.message);
  }
  },
  { secrets: [...TELEGRAM_SECRETS] }
);

export const completeTutorial = userOnCall(async (_data, auth) => {
  try {
    if (!auth) {
      throw new HttpsError('unauthenticated', 'Must be authenticated');
    }

    const uid = auth.uid;

    const result = await db.runTransaction(async (transaction) => {
      const userRef = db.collection('users').doc(uid);
      const userSnap = await transaction.get(userRef);
      if (!userSnap.exists) {
        throw new HttpsError('not-found', 'Usuario no encontrado');
      }

      transaction.update(userRef, {
        tutorialCompleted: true,
        updatedAt: Date.now(),
      });

      return { success: true, message: 'Tutorial completado' };
    });

    logger.info('completeTutorial', { uid });
    return result;
  } catch (error: any) {
    logger.error('completeTutorial error:', error);
    if (error instanceof HttpsError) throw error;
    throw new HttpsError('internal', error.message);
  }
});
