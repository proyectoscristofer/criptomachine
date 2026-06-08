import type { Farm, User } from '../types';
import { resolveAuthUid } from '../utils/resolveAuthUid';
import { getFirestoreErrorMessage } from '../utils/firestoreErrors';
import i18n from '../i18n';

export async function ensureUserDocuments(
  hintUid?: string,
  hintEmail?: string | null
): Promise<{ ok: boolean; error?: string }> {
  try {
    const uid = await resolveAuthUid(hintUid);
    const { auth, db } = await import('../config/firebase');
    const { doc, getDoc, setDoc } = await import('firebase/firestore');

    const email = (hintEmail || auth.currentUser?.email || '').trim().toLowerCase();
    const now = Date.now();

    const userRef = doc(db, 'users', uid);
    const userSnap = await getDoc(userRef);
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
      await setDoc(userRef, userDoc);
    }

    const farmRef = doc(db, 'farms', uid);
    const farmSnap = await getDoc(farmRef);
    if (!farmSnap.exists()) {
      const farmDoc: Farm = {
        uid,
        asics: [],
        totalProduction: 0,
        totalEnergyCost: 0,
        createdAt: now,
        updatedAt: now,
      };
      await setDoc(farmRef, farmDoc);
    }

    return { ok: true };
  } catch (error) {
    const message = getFirestoreErrorMessage(error, i18n.t('errors.data.createAccountFailed'));
    return { ok: false, error: message };
  }
}
