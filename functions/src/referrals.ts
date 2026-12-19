import * as admin from 'firebase-admin';
import { logger } from 'firebase-functions/v2';
import { economyOnCall, HttpsError, userOnCall } from './callable';
import { assertFarmIntegrity, round2 } from './security';
import { MACHINE_CONFIGS } from './machines';
import { syncFarmEconomyFromConfig } from './asicEconomy';
import { addMachineToFarmOrInventory, createAsicFromConfig } from './inventory';
import {
  REFERRAL_FIRST_MACHINE_COUPONS,
  REFERRAL_POINTS_FOR_REWARD,
  REFERRAL_POINTS_PER_REFERRAL,
  REFERRAL_REWARD_MACHINE,
} from './config/referrals';
import { ensureReferralRelationDoc } from './referralProductionShare';
import { createUserNotification, queueUserNotification } from './userNotifications';
import { isReferrerFirstPurchasePromoEnabled } from './referralFirstPurchasePromo';

const NICKNAME_RE = /^[a-zA-Z0-9_]{3,16}$/;

export function normalizeReferralNickname(code: string): string | null {
  const trimmed = code.trim();
  return NICKNAME_RE.test(trimmed) ? trimmed : null;
}

interface BuyerForReferral {
  nickname?: string;
  referrerId?: string;
  referralLinkedAt?: number;
  referralFirstMachineCouponRewardGranted?: boolean;
  referralFirstMachinePointsGranted?: boolean;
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
    /** Preloaded when buyer.referrerId is already linked at registration. */
    referrerDocSnap?: admin.firestore.DocumentSnapshot;
  }
): Promise<FirstMachineReferralResult> {
  const result: FirstMachineReferralResult = {};
  const needsReferralCatchUp =
    !opts.buyer.referralFirstMachinePointsGranted &&
    (!!opts.buyer.referrerId || !!opts.referralCode);

  if (!opts.isFirstMachine && !needsReferralCatchUp) {
    return result;
  }

  let referrerDoc: admin.firestore.QueryDocumentSnapshot | undefined;
  let referrerUid: string | undefined;

  if (opts.referrerDocSnap?.exists && opts.buyer.referrerId) {
    referrerUid = opts.buyer.referrerId;
    if (referrerUid === opts.buyerUid) {
      return result;
    }
    referrerDoc = opts.referrerDocSnap as admin.firestore.QueryDocumentSnapshot;
  } else if (opts.referralCode) {
    const referrerNickname = normalizeReferralNickname(opts.referralCode);
    if (!referrerNickname || referrerNickname === opts.buyer.nickname) {
      return result;
    }

    const nicknameSnap =
      opts.referrerSnap ?? (await transaction.get(buildReferrerNicknameQuery(referrerNickname)));
    if (nicknameSnap.size !== 1) {
      return result;
    }

    referrerDoc = nicknameSnap.docs[0];
    referrerUid = referrerDoc.id;
    if (referrerUid === opts.buyerUid) {
      return result;
    }

    if (!opts.buyer.referrerId) {
      opts.userUpdates.referrerId = referrerUid;
      opts.userUpdates.referralLinkedAt = Date.now();
      result.linkedReferrerId = referrerUid;
    } else if (!opts.buyer.referralLinkedAt) {
      opts.userUpdates.referralLinkedAt = Date.now();
    }
  } else {
    return result;
  }

  if (!referrerDoc || !referrerUid) {
    return result;
  }

  const referrerData = referrerDoc.data() as ReferrerUser;
  const referrerUpdates: Record<string, unknown> = {
    updatedAt: Date.now(),
  };
  let shouldUpdateReferrer = false;

  if (!opts.buyer.referralFirstMachinePointsGranted) {
    referrerUpdates.referralPoints =
      (referrerData.referralPoints ?? 0) + REFERRAL_POINTS_PER_REFERRAL;
    opts.userUpdates.referralFirstMachinePointsGranted = true;
    result.pointsGranted = REFERRAL_POINTS_PER_REFERRAL;
    shouldUpdateReferrer = true;

    queueUserNotification(transaction, {
      uid: referrerUid,
      type: 'referral_points',
      params: {
        points: REFERRAL_POINTS_PER_REFERRAL,
        totalPoints: (referrerData.referralPoints ?? 0) + REFERRAL_POINTS_PER_REFERRAL,
        referralNickname: opts.buyer.nickname ?? '',
      },
    });
  }

  if (!opts.buyer.referralFirstMachineCouponRewardGranted) {
    const currentCoupons = referrerData.coupons ?? 0;
    referrerUpdates.coupons = currentCoupons + REFERRAL_FIRST_MACHINE_COUPONS;
    opts.userUpdates.referralFirstMachineCouponRewardGranted = true;
    result.couponsGranted = REFERRAL_FIRST_MACHINE_COUPONS;
    shouldUpdateReferrer = true;

    queueUserNotification(transaction, {
      uid: referrerUid,
      type: 'referral_coupons',
      params: {
        coupons: REFERRAL_FIRST_MACHINE_COUPONS,
        referralNickname: opts.buyer.nickname ?? '',
      },
    });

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

/** Vincula al referidor por nickname al registrarse (persiste referrerId en el servidor). */
export const linkReferralNickname = userOnCall(async (data: { referralNickname?: string }, auth) => {
  const uid = auth.uid;
  const nickname = normalizeReferralNickname(data?.referralNickname ?? '');
  if (!nickname) {
    throw new HttpsError('invalid-argument', 'Código de referido inválido.');
  }

  let linkedReferrerUid: string | undefined;
  let referredLabel: string | undefined;

  await getDb().runTransaction(async (transaction) => {
    const userRef = getDb().collection('users').doc(uid);
    const userSnap = await transaction.get(userRef);
    if (!userSnap.exists) {
      throw new HttpsError('not-found', 'Usuario no encontrado');
    }

    const user = userSnap.data() as BuyerForReferral & { email?: string };
    if (user.referrerId) {
      return;
    }
    if (user.nickname && user.nickname === nickname) {
      return;
    }

    const referrerSnap = await transaction.get(buildReferrerNicknameQuery(nickname));
    if (referrerSnap.size !== 1) {
      return;
    }

    const referrerUid = referrerSnap.docs[0].id;
    if (referrerUid === uid) {
      return;
    }

    linkedReferrerUid = referrerUid;
    referredLabel = user.nickname?.trim() || user.email?.trim() || '—';

    const promoEnabled = await isReferrerFirstPurchasePromoEnabled(referrerUid, transaction);
    const userUpdates: Record<string, unknown> = {
      referrerId: referrerUid,
      referralLinkedAt: Date.now(),
      updatedAt: Date.now(),
    };
    if (promoEnabled) {
      userUpdates.referralFirstPurchaseDiscountEligible = true;
    }

    transaction.update(userRef, userUpdates);
  });

  if (linkedReferrerUid) {
    await ensureReferralRelationDoc({
      referrerId: linkedReferrerUid,
      referredUid: uid,
      referredNickname: referredLabel,
    });

    await createUserNotification({
      uid: linkedReferrerUid,
      type: 'referral_signup',
      params: {
        referralNickname: referredLabel ?? '—',
      },
    });
  }

  logger.info('linkReferralNickname', { uid, nickname, linkedReferrerUid });

  return {
    success: true,
    message: 'Referido vinculado.',
  };
});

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

    if (farmData) {
      const syncedFarm = syncFarmEconomyFromConfig(farmData);
      assertFarmIntegrity(syncedFarm.asics, MACHINE_CONFIGS);
    }

    const now = Date.now();
    const asicId = `${machineType}-${now}`;
    const newAsic = createAsicFromConfig(machineType, machineConfig, asicId);

    const newPoints = points - REFERRAL_POINTS_FOR_REWARD;
    transaction.update(userRef, {
      referralPoints: newPoints,
      updatedAt: now,
    });

    queueUserNotification(transaction, {
      uid,
      type: 'referral_reward',
      params: {
        machineType,
        pointsSpent: REFERRAL_POINTS_FOR_REWARD,
        pointsRemaining: newPoints,
      },
    });

    const { destination } = await addMachineToFarmOrInventory(
      transaction,
      uid,
      newAsic,
      user
    );

    return {
      asicId,
      referralPoints: newPoints,
      machineType,
      destination,
    };
  });

  logger.info('claimReferralReward', { uid, machineType: result.machineType });

  return {
    success: true,
    message: `¡Máquina ${machineType} reclamada! Se descontaron ${REFERRAL_POINTS_FOR_REWARD} puntos de referidos.`,
    data: result,
  };
});
