import * as admin from 'firebase-admin';
import { legacyOnCall, HttpsError } from './callable';
import { assertIsAdmin } from './admin';
import { enforceAdminRateLimit } from './security';
import { normalizeReferralNickname } from './referrals';
import { REFERRAL_FIRST_PURCHASE_DISCOUNT_RATE } from './config/referrals';

const COLLECTION = 'referral_first_purchase_promo';

export { REFERRAL_FIRST_PURCHASE_DISCOUNT_RATE };

function getDb() {
  return admin.firestore();
}

export interface ReferralFirstPurchasePromoDoc {
  uid: string;
  nickname: string;
  addedAt: number;
  addedBy: string;
}

export async function isReferrerFirstPurchasePromoEnabled(
  referrerId: string,
  transaction?: admin.firestore.Transaction
): Promise<boolean> {
  const ref = getDb().collection(COLLECTION).doc(referrerId);
  const snap = transaction ? await transaction.get(ref) : await ref.get();
  return snap.exists;
}

async function resolveReferrerIdFromNickname(nickname: string): Promise<string | null> {
  const normalized = normalizeReferralNickname(nickname);
  if (!normalized) return null;
  const snap = await getDb().collection('users').where('nickname', '==', normalized).limit(2).get();
  if (snap.size !== 1) return null;
  return snap.docs[0].id;
}

function mapPromoDoc(id: string, data: ReferralFirstPurchasePromoDoc) {
  return {
    uid: id,
    nickname: data.nickname,
    addedAt: data.addedAt,
    addedBy: data.addedBy,
  };
}

/** Comprueba si un nickname de referido tiene la promo de 10% en primera compra activa (público). */
export const checkReferralFirstPurchasePromo = legacyOnCall(async (data) => {
  const nickname = normalizeReferralNickname(String(data?.referralNickname ?? ''));
  if (!nickname) {
    return { success: true, data: { eligible: false } };
  }

  const referrerId = await resolveReferrerIdFromNickname(nickname);
  if (!referrerId) {
    return { success: true, data: { eligible: false } };
  }

  const eligible = await isReferrerFirstPurchasePromoEnabled(referrerId);
  return { success: true, data: { eligible } };
});

export const getReferralFirstPurchasePromoAdmin = legacyOnCall(async (_data, auth) => {
  await assertIsAdmin(auth);
  await enforceAdminRateLimit(auth.uid, 'getReferralFirstPurchasePromoAdmin');

  const snap = await getDb().collection(COLLECTION).orderBy('addedAt', 'desc').limit(200).get();
  const users = snap.docs.map((doc) =>
    mapPromoDoc(doc.id, doc.data() as ReferralFirstPurchasePromoDoc)
  );

  return {
    success: true,
    data: {
      users,
      total: users.length,
    },
  };
});

export const addReferralFirstPurchasePromoUser = legacyOnCall(async (data, auth) => {
  await assertIsAdmin(auth);
  await enforceAdminRateLimit(auth.uid, 'addReferralFirstPurchasePromoUser');

  const nickname = normalizeReferralNickname(String(data?.nickname ?? ''));
  if (!nickname) {
    throw new HttpsError('invalid-argument', 'Nickname inválido (3–16 caracteres).');
  }

  const userSnap = await getDb().collection('users').where('nickname', '==', nickname).limit(2).get();
  if (userSnap.size !== 1) {
    throw new HttpsError('not-found', 'Usuario no encontrado con ese nickname.');
  }

  const uid = userSnap.docs[0].id;
  const now = Date.now();
  const doc: ReferralFirstPurchasePromoDoc = {
    uid,
    nickname,
    addedAt: now,
    addedBy: auth.uid,
  };

  await getDb().collection(COLLECTION).doc(uid).set(doc);

  return {
    success: true,
    message: 'Usuario agregado a la promo de primera compra.',
    data: mapPromoDoc(uid, doc),
  };
});

export const removeReferralFirstPurchasePromoUser = legacyOnCall(async (data, auth) => {
  await assertIsAdmin(auth);
  await enforceAdminRateLimit(auth.uid, 'removeReferralFirstPurchasePromoUser');

  const uid = String(data?.uid ?? '').trim();
  if (!uid) {
    throw new HttpsError('invalid-argument', 'UID requerido.');
  }

  const ref = getDb().collection(COLLECTION).doc(uid);
  const snap = await ref.get();
  if (!snap.exists) {
    throw new HttpsError('not-found', 'Usuario no está en la lista promo.');
  }

  await ref.delete();

  return {
    success: true,
    message: 'Usuario eliminado de la promo de primera compra.',
  };
});
