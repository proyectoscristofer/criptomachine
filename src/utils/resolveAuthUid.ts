import i18n from '../i18n';
import { waitForAuthToken } from './firebaseAuthReady';

/** Espera a que Firebase Auth tenga usuario (restaura sesión en PWA) */
export async function resolveAuthUid(hintUid?: string): Promise<string> {
  const { auth } = await import('../config/firebase');
  const { onAuthStateChanged } = await import('firebase/auth');

  const existing = auth.currentUser;
  if (existing?.uid) {
    await waitForAuthToken(true, existing.uid);
    return existing.uid;
  }

  if (!hintUid) {
    throw new Error(i18n.t('errors.firestore.unauthenticated'));
  }

  return new Promise((resolve, reject) => {
    const timeout = window.setTimeout(() => {
      unsubscribe();
      reject(new Error(i18n.t('errors.firestore.unauthenticated')));
    }, 8000);

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (!user?.uid) return;
      window.clearTimeout(timeout);
      unsubscribe();
      void waitForAuthToken(true, user.uid).then(() => resolve(user.uid));
    });
  });
}
