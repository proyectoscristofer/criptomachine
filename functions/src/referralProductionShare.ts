import * as admin from 'firebase-admin';
import { logger } from 'firebase-functions/v2';
import { economyOnCall, HttpsError, userOnCall } from './callable';
import { round2 } from './security';
import {
  REFERRAL_ACCRUAL_INTERVAL_MS,
  REFERRAL_PRODUCTION_BOOST_MS,
  REFERRAL_PRODUCTION_SHARE_RATE,
} from './config/referrals';

export interface ReferralRelation {
  referrerId: string;
  referredUid: string;
  referredNickname: string;
  linkedAt: number;
  expiresAt: number;
  lastAccrualAt: number;
  pendingMcm: number;
  totalAccruedMcm: number;
}

export interface ReferralMemberSummary {
  referredUid: string;
  nickname: string;
  dailyProduction: number;
  pendingMcm: number;
  totalAccruedMcm: number;
  linkedAt: number;
  expiresAt: number;
  active: boolean;
  dailyShareEstimate: number;
  daysRemaining: number;
}

function calcDaysRemaining(expiresAt: number, now: number): number {
  if (now >= expiresAt) return 0;
  return Math.ceil((expiresAt - now) / (24 * 60 * 60 * 1000));
}

function getDb() {
  return admin.firestore();
}

export function referralRelationDocId(referrerId: string, referredUid: string) {
  return `${referrerId}_${referredUid}`;
}

export function referralRelationRef(referrerId: string, referredUid: string) {
  return getDb()
    .collection('referral_relations')
    .doc(referralRelationDocId(referrerId, referredUid));
}

export function buildInitialReferralRelation(opts: {
  referrerId: string;
  referredUid: string;
  referredNickname?: string;
  linkedAt?: number;
}): ReferralRelation {
  const linkedAt = opts.linkedAt ?? Date.now();
  return {
    referrerId: opts.referrerId,
    referredUid: opts.referredUid,
    referredNickname: opts.referredNickname?.trim() || '—',
    linkedAt,
    expiresAt: linkedAt + REFERRAL_PRODUCTION_BOOST_MS,
    lastAccrualAt: linkedAt,
    pendingMcm: 0,
    totalAccruedMcm: 0,
  };
}

export function applyReferralProductionAccrual(
  relation: ReferralRelation,
  dailyProduction: number,
  now: number
): { relation: ReferralRelation; accrualAdded: number } {
  const updated = { ...relation };

  if (now >= relation.expiresAt) {
    return { relation: updated, accrualAdded: 0 };
  }

  const singlePeriodMcm = round2(dailyProduction * REFERRAL_PRODUCTION_SHARE_RATE);

  // Migrar pendiente apilado del modelo anterior (máx. un ciclo)
  if (singlePeriodMcm > 0 && updated.pendingMcm > singlePeriodMcm) {
    updated.pendingMcm = singlePeriodMcm;
  }

  // Pausado mientras haya recompensa sin reclamar
  if (updated.pendingMcm > 0) {
    return { relation: updated, accrualAdded: 0 };
  }

  if (now < relation.lastAccrualAt + REFERRAL_ACCRUAL_INTERVAL_MS) {
    return { relation: updated, accrualAdded: 0 };
  }

  updated.pendingMcm = singlePeriodMcm;
  return { relation: updated, accrualAdded: singlePeriodMcm };
}

export async function ensureReferralRelationDoc(opts: {
  referrerId: string;
  referredUid: string;
  referredNickname?: string;
  linkedAt?: number;
}): Promise<void> {
  const ref = referralRelationRef(opts.referrerId, opts.referredUid);
  const snap = await ref.get();
  if (snap.exists) {
    const data = snap.data() as ReferralRelation;
    const nickname = opts.referredNickname?.trim();
    if (nickname && nickname !== data.referredNickname) {
      await ref.set({ referredNickname: nickname, updatedAt: Date.now() }, { merge: true });
    }
    return;
  }

  await ref.set({
    ...buildInitialReferralRelation(opts),
    createdAt: Date.now(),
    updatedAt: Date.now(),
  });
}

export async function syncReferrerRelations(referrerId: string): Promise<ReferralMemberSummary[]> {
  const db = getDb();
  const now = Date.now();
  const referredSnap = await db.collection('users').where('referrerId', '==', referrerId).get();

  if (referredSnap.empty) {
    return [];
  }

  const summaries: ReferralMemberSummary[] = [];
  const batch = db.batch();
  let writes = 0;

  for (const referredDoc of referredSnap.docs) {
    const referredUid = referredDoc.id;
    const referredUser = referredDoc.data() as {
      nickname?: string;
      referralLinkedAt?: number;
      createdAt?: number;
    };
    const nickname = referredUser.nickname?.trim() || '—';

    const relationRef = referralRelationRef(referrerId, referredUid);
    const relationSnap = await relationRef.get();

    let relation: ReferralRelation;
    if (!relationSnap.exists) {
      const linkedAt =
        referredUser.referralLinkedAt ?? referredUser.createdAt ?? now;
      relation = buildInitialReferralRelation({
        referrerId,
        referredUid,
        referredNickname: nickname,
        linkedAt,
      });
    } else {
      relation = relationSnap.data() as ReferralRelation;
      relation.referredNickname = nickname;
    }

    const farmSnap = await db.collection('farms').doc(referredUid).get();
    const dailyProduction = farmSnap.exists
      ? round2(Number(farmSnap.data()?.totalProduction ?? 0))
      : 0;

    const { relation: updatedRelation } = applyReferralProductionAccrual(
      relation,
      dailyProduction,
      now
    );

    batch.set(
      relationRef,
      {
        ...updatedRelation,
        updatedAt: now,
      },
      { merge: true }
    );
    writes += 1;

    summaries.push({
      referredUid,
      nickname: updatedRelation.referredNickname,
      dailyProduction,
      pendingMcm: updatedRelation.pendingMcm,
      totalAccruedMcm: updatedRelation.totalAccruedMcm,
      linkedAt: updatedRelation.linkedAt,
      expiresAt: updatedRelation.expiresAt,
      active: now < updatedRelation.expiresAt,
      dailyShareEstimate: round2(dailyProduction * REFERRAL_PRODUCTION_SHARE_RATE),
      daysRemaining: calcDaysRemaining(updatedRelation.expiresAt, now),
    });
  }

  if (writes > 0) {
    await batch.commit();
  }

  summaries.sort((a, b) => b.pendingMcm - a.pendingMcm || b.linkedAt - a.linkedAt);
  return summaries;
}

export const getMyReferrals = userOnCall(async (_data, auth) => {
  const uid = auth.uid;
  const referrals = await syncReferrerRelations(uid);
  const totalPendingMcm = round2(referrals.reduce((sum, r) => sum + r.pendingMcm, 0));
  const totalDailyShareEstimate = round2(
    referrals.reduce((sum, r) => sum + r.dailyShareEstimate, 0)
  );

  return {
    success: true,
    message: 'Referidos sincronizados.',
    data: {
      referrals,
      totalPendingMcm,
      totalDailyShareEstimate,
    },
  };
});

export const claimReferralProductionEarnings = economyOnCall(
  'claimReferralProductionEarnings',
  async (_data, auth) => {
    const uid = auth.uid;
    const referrals = await syncReferrerRelations(uid);
    const totalPendingMcm = round2(referrals.reduce((sum, r) => sum + r.pendingMcm, 0));

    if (totalPendingMcm <= 0) {
      throw new HttpsError('failed-precondition', 'No hay MCM de referidos por reclamar.');
    }

    const result = await getDb().runTransaction(async (transaction) => {
      const userRef = getDb().collection('users').doc(uid);

      // Firestore exige que TODAS las lecturas ocurran antes de cualquier escritura.
      // Leemos primero el usuario y todas las relaciones con pendiente, y solo
      // después aplicamos las escrituras.
      const relationRefs = referrals
        .filter((member) => member.pendingMcm > 0)
        .map((member) => referralRelationRef(uid, member.referredUid));

      const [userSnap, ...relationSnaps] = await Promise.all([
        transaction.get(userRef),
        ...relationRefs.map((ref) => transaction.get(ref)),
      ]);

      if (!userSnap.exists) {
        throw new HttpsError('not-found', 'Usuario no encontrado');
      }

      const userData = userSnap.data() as { balance?: number };

      // Preparamos todas las escrituras de relaciones tras completar las lecturas.
      const claimedAt = Date.now();
      const relationWrites: Array<{
        ref: admin.firestore.DocumentReference;
        totalAccruedMcm: number;
      }> = [];
      let claimedTotal = 0;

      for (const relationSnap of relationSnaps) {
        if (!relationSnap.exists) continue;

        const relation = relationSnap.data() as ReferralRelation;
        const pending = round2(relation.pendingMcm ?? 0);
        if (pending <= 0) continue;

        claimedTotal = round2(claimedTotal + pending);
        relationWrites.push({
          ref: relationSnap.ref,
          totalAccruedMcm: round2((relation.totalAccruedMcm ?? 0) + pending),
        });
      }

      if (claimedTotal <= 0) {
        throw new HttpsError('failed-precondition', 'No hay MCM de referidos por reclamar.');
      }

      for (const write of relationWrites) {
        transaction.update(write.ref, {
          pendingMcm: 0,
          lastAccrualAt: claimedAt,
          totalAccruedMcm: write.totalAccruedMcm,
          updatedAt: claimedAt,
        });
      }

      const newBalance = round2((userData.balance ?? 0) + claimedTotal);
      transaction.update(userRef, {
        balance: newBalance,
        updatedAt: Date.now(),
      });

      const ledgerRef = getDb().collection('economy_ledger').doc();
      transaction.set(ledgerRef, {
        uid,
        action: 'claimReferralProductionEarnings',
        type: 'referral_production_share',
        amount: claimedTotal,
        balanceAfter: newBalance,
        ts: Date.now(),
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      return {
        claimedMcm: claimedTotal,
        newBalance,
      };
    });

    logger.info('claimReferralProductionEarnings', { uid, claimedMcm: result.claimedMcm });

    return {
      success: true,
      message: `Reclamaste ${result.claimedMcm} MCM de tus referidos.`,
      data: result,
    };
  }
);
