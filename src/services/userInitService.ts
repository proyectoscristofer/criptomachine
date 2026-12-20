import { isLocalSession } from '../config/devMode';
import { resolveAuthUid } from '../utils/resolveAuthUid';
import { getFirestoreErrorMessage } from '../utils/firestoreErrors';
import i18n from '../i18n';

export async function ensureUserDocuments(
  hintUid?: string
): Promise<{ ok: boolean; error?: string }> {
  if (isLocalSession()) {
    return { ok: true };
  }

  try {
    await resolveAuthUid(hintUid);

    const { cloudFunctionsService } = await import('./cloudFunctionsService');
    const result = await cloudFunctionsService.initializeUser();
    if (result.success) {
      return { ok: true };
    }

    console.warn('initializeUser failed:', result.error ?? result.message);
    return { ok: false, error: result.error ?? result.message };
  } catch (error) {
    const message = getFirestoreErrorMessage(error, i18n.t('errors.data.createAccountFailed'));
    return { ok: false, error: message };
  }
}
