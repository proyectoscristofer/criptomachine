import i18n from '../i18n';
import { auth } from '../config/firebase';

const AUTH_READY_MAX_ATTEMPTS = 8;
const AUTH_READY_DELAY_MS = 150;

/** Espera a que el token de Auth esté listo antes de Firestore/Functions */
export async function waitForAuthToken(forceRefresh = false, expectedUid?: string): Promise<void> {
  for (let attempt = 0; attempt < AUTH_READY_MAX_ATTEMPTS; attempt++) {
    const user = auth.currentUser;
    if (user && (!expectedUid || user.uid === expectedUid)) {
      await user.getIdToken(forceRefresh || attempt > 0);
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, AUTH_READY_DELAY_MS));
  }
  if (expectedUid) {
    throw new Error(i18n.t('auth.context.sessionExpired'));
  }
}
