import type { Farm, User } from '../types';
import { isLocalSession } from '../config/devMode';
import { resolveAuthUid } from '../utils/resolveAuthUid';
import { getFirestoreErrorMessage } from '../utils/firestoreErrors';
import i18n from '../i18n';

async function createUserDocumentsClientSide(
  uid: string,
  email: string
): Promise<void> {
  const { db } = await import('../config/firebase');
  const { doc, runTransaction } = await import('firebase/firestore');
  const now = Date.now();

  const userRef = doc(db, 'users', uid);
  const farmRef = doc(db, 'farms', uid);

  await runTransaction(db, async (transaction) => {
    const userSnap = await transaction.get(userRef);
    if (!userSnap.exists()) {
      const userDoc: User = {
        uid,
        email,
        balance: 0,
        coupons: 0,
        hasRecharged: false,
        welcomeBonusClaimed: false,
        profileComplete: false,
        tutorialAreasSeen: {},
        createdAt: now,
        updatedAt: now,
      };
      transaction.set(userRef, userDoc);
    }

    const farmSnap = await transaction.get(farmRef);
    if (!farmSnap.exists()) {
      const farmDoc: Farm = {
        uid,
        asics: [],
        totalProduction: 0,
        totalEnergyCost: 0,
        createdAt: now,
        updatedAt: now,
      };
      transaction.set(farmRef, farmDoc);
    }
  });
}

export async function ensureUserDocuments(
  hintUid?: string,
  hintEmail?: string | null
): Promise<{ ok: boolean; error?: string }> {
  if (isLocalSession()) {
    return { ok: true };
  }

  try {
    const uid = await resolveAuthUid(hintUid);
    const { auth } = await import('../config/firebase');
    const email = (hintEmail || auth.currentUser?.email || '').trim().toLowerCase();

    const { cloudFunctionsService } = await import('./cloudFunctionsService');
    const result = await cloudFunctionsService.initializeUser();
    if (result.success) {
      return { ok: true };
    }

    console.warn('initializeUser failed, using client fallback:', result.error ?? result.message);
    await createUserDocumentsClientSide(uid, email);
    return { ok: true };
  } catch (error) {
    const message = getFirestoreErrorMessage(error, i18n.t('errors.data.createAccountFailed'));
    return { ok: false, error: message };
  }
}
