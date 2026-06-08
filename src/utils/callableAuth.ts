import i18n from '../i18n';
import { waitForAuthToken } from './firebaseAuthReady';

/** Garantiza token Firebase Auth antes de invocar Cloud Functions */
export async function ensureCallableAuth(): Promise<string> {
  const { auth } = await import('../config/firebase');
  const user = auth.currentUser;

  if (!user) {
    throw new Error(i18n.t('errors.server.mustAuthenticate'));
  }

  try {
    await user.reload();
  } catch {
    /* red lenta o offline: seguir con token actual */
  }

  await waitForAuthToken(true, user.uid);
  return user.uid;
}
