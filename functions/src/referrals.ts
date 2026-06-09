import * as admin from 'firebase-admin';
import { logger } from 'firebase-functions/v2';
import { economyOnCall, HttpsError } from './callable';
import { assertFarmHasSlotForMachine } from './farmSlots';
import { assertFarmIntegrity, round2 } from './security';
import { MACHINE_CONFIGS } from './machines';
import { syncFarmEconomyFromConfig } from './asicEconomy';
import { REPAIR_CYCLE_MS } from './machineBalance';
import {
  REFERRAL_FIRST_MACHINE_COUPONS,
  REFERRAL_POINTS_FOR_REWARD,
  REFERRAL_POINTS_PER_REFERRAL,
  REFERRAL_REWARD_MACHINE,
} from './config/referrals';

const NICKNAME_RE = /^[a-zA-Z0-9_]{3,16}$/;

export function normalizeReferralNickname(code: string): string | null {
  const trimmed = code.trim();
  return NICKNAME_RE.test(trimmed) ? trimmed : null;
}

interface BuyerForReferral {
  nickname?: string;
  hasRecharged?: boolean;
  referralFirstMachineCouponRewardGranted?: boolean;
}

interface ReferrerUser {
  coupons?: number;
  referralPoints?: number;
}

export interface FirstMachineReferralResult {
  linkedReferrerId?: string;
  couponsGranted?: number;
  pointsGranted?: number;
}

/** Otorga puntos y cupones al referidor en la primera compra de máquina del referido. */
export function buildReferrerNicknameQuery(referrerNickname: string) {
  return getDb().collection('users').where('nickname', '==', referrerNickname).limit(2);
}

export async function applyFirstMachineReferralRewards(
  transaction: admin.firestore.Transaction,
  opts: {
    buyerUid: string;
    buyer: BuyerForReferral;
    isFirstMachine: boolean;
    referralCode?: string;
    userUpdates: Record<string, unknown>;
    /** Preloaded in buyAsic so all transaction reads happen before writes. */
    referrerSnap?: admin.firestore.QuerySnapshot;
  }
): Promise<FirstMachineReferralResult> {
  const result: FirstMachineReferralResult = {};
  if (!opts.isFirstMachine || !opts.referralCode) {
    return result;
  }

  const referrerNickname = normalizeReferralNickname(opts.referralCode);
  if (!referrerNickname || referrerNickname === opts.buyer.nickname) {
    return result;
  }

  const nicknameSnap =
    opts.referrerSnap ?? (await transaction.get(buildReferrerNicknameQuery(referrerNickname)));
  if (nicknameSnap.size !== 1) {
    return result;
  }

  const referrerDoc = nicknameSnap.docs[0];
  const referrerUid = referrerDoc.id;
  if (referrerUid === opts.buyerUid) {
    return result;
  }

  const referrerData = referrerDoc.data() as ReferrerUser;
  const referrerUpdates: Record<string, unknown> = {
    updatedAt: Date.now(),
  };
  let shouldUpdateReferrer = false;

  if (!opts.buyer.hasRecharged) {
    referrerUpdates.referralPoints =
      (referrerData.referralPoints ?? 0) + REFERRAL_POINTS_PER_REFERRAL;
    opts.userUpdates.hasRecharged = true;
    opts.userUpdates.referrerId = referrerUid;
    result.linkedReferrerId = referrerUid;
    result.pointsGranted = REFERRAL_POINTS_PER_REFERRAL;
    shouldUpdateReferrer = true;
  }

  if (!opts.buyer.referralFirstMachineCouponRewardGranted) {
    const currentCoupons = referrerData.coupons ?? 0;
    referrerUpdates.coupons = currentCoupons + REFERRAL_FIRST_MACHINE_COUPONS;
    opts.userUpdates.referralFirstMachineCouponRewardGranted = true;
    result.couponsGranted = REFERRAL_FIRST_MACHINE_COUPONS;
    shouldUpdateReferrer = true;

    const ledgerRef = getDb().collection('economy_ledger').doc();
    transaction.set(ledgerRef, {
      uid: referrerUid,
      referredUid: opts.buyerUid,
      action: 'referralFirstMachineCoupons',
      type: 'referral_reward',
      amount: REFERRAL_FIRST_MACHINE_COUPONS,
      couponsAfter: currentCoupons + REFERRAL_FIRST_MACHINE_COUPONS,
      ts: Date.now(),
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });
  }

  if (shouldUpdateReferrer) {
    transaction.update(referrerDoc.ref, referrerUpdates);
  }

  return result;
}

function getDb() {
  return admin.firestore();
}

interface UserDoc {
  uid: string;
  balance: number;
  referralPoints?: number;
  farmExtraSlots?: number;
}

interface FarmDoc {
  uid: string;
  asics: Array<{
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
  }>;
  totalProduction: number;
  totalEnergyCost: number;
  createdAt: number;
  updatedAt: number;
}

export const claimReferralReward = economyOnCall('claimReferralReward', async (_data, auth) => {
  const uid = auth.uid;
  const machineType = REFERRAL_REWARD_MACHINE;
  const machineConfig = MACHINE_CONFIGS[machineType];

  if (!machineConfig) {
    throw new HttpsError('internal', 'Recompensa de referidos no configurada.');
  }

  const result = await getDb().runTransaction(async (transaction) => {
    const userRef = getDb().collection('users').doc(uid);
    const farmRef = getDb().collection('farms').doc(uid);
    const userSnap = await transaction.get(userRef);
    const farmSnap = await transaction.get(farmRef);

    if (!userSnap.exists) {
      throw new HttpsError('not-found', 'Usuario no encontrado');
    }

    const user = userSnap.data() as UserDoc;
    const points = user.referralPoints ?? 0;

    if (points < REFERRAL_POINTS_FOR_REWARD) {
      throw new HttpsError(
        'failed-precondition',
        `Necesitas ${REFERRAL_POINTS_FOR_REWARD} puntos de referidos para reclamar la máquina Spark.`
      );
    }

    const farmData = farmSnap.exists ? (farmSnap.data() as FarmDoc) : null;
    const machineCount = farmData?.asics.length ?? 0;
    assertFarmHasSlotForMachine(machineCount, user);

    if (farmData) {
      const syncedFarm = syncFarmEconomyFromConfig(farmData);
      assertFarmIntegrity(syncedFarm.asics, MACHINE_CONFIGS);
    }

    const now = Date.now();
    const asicId = `${machineType}-${now}`;
    const newAsic = {
      id: asicId,
      type: machineType,
      level: machineConfig.level,
      status: 'active' as const,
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

    const newPoints = points - REFERRAL_POINTS_FOR_REWARD;
    transaction.update(userRef, {
      referralPoints: newPoints,
      updatedAt: now,
    });

    if (farmSnap.exists && farmData) {
      transaction.update(farmRef, {
        asics: [...farmData.asics, newAsic],
        totalProduction: round2(farmData.totalProduction + machineConfig.production),
        totalEnergyCost: round2(farmData.totalEnergyCost + machineConfig.energyCost),
        updatedAt: now,
      });
    } else {
      transaction.set(farmRef, {
        uid,
        asics: [newAsic],
        totalProduction: machineConfig.production,
        totalEnergyCost: machineConfig.energyCost,
        createdAt: now,
        updatedAt: now,
      });
    }

    return {
      asicId,
      referralPoints: newPoints,
      machineType,
    };
  });

  logger.info('claimReferralReward', { uid, machineType: result.machineType });

  return {
    success: true,
    message: `¡Máquina ${machineType} reclamada! Se descontaron ${REFERRAL_POINTS_FOR_REWARD} puntos de referidos.`,
    data: result,
  };
});
