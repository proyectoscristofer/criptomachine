import i18n from '../i18n';
import { auth } from '../config/firebase';
import {
  GoogleAuthProvider,
  getRedirectResult,
  signInWithPopup,
  signInWithRedirect,
  type UserCredential,
} from 'firebase/auth';
import { isInstalledPwa, isMobileDevice } from '../utils/mobilePwa';

export function createGoogleProvider(): GoogleAuthProvider {
  const provider = new GoogleAuthProvider();
  provider.addScope('email');
  provider.addScope('profile');
  provider.setCustomParameters({ prompt: 'select_account' });
  return provider;
}

function shouldUseGoogleRedirect(): boolean {
  return isMobileDevice() || isInstalledPwa();
}

function mapAuthError(code: string, message?: string): string {
  switch (code) {
    case 'auth/popup-closed-by-user':
      return i18n.t('auth.google.popupClosed');
    case 'auth/popup-blocked':
      return i18n.t('auth.google.popupBlocked');
    case 'auth/cancelled-popup-request':
      return i18n.t('auth.google.cancelledPopup');
    case 'auth/network-request-failed':
      return i18n.t('auth.google.networkFailed');
    case 'auth/unauthorized-domain':
      return i18n.t('auth.google.unauthorizedDomain');
    case 'auth/operation-not-allowed':
      return i18n.t('auth.google.operationNotAllowed');
    case 'auth/account-exists-with-different-credential':
      return i18n.t('auth.google.accountExists');
    case 'permission-denied':
      return i18n.t('auth.google.permissionDenied');
    default:
      if (message && /insufficient permissions/i.test(message)) {
        return i18n.t('auth.google.insufficientPermissions');
      }
      return message || i18n.t('auth.google.generic');
  }
}

export function getAuthErrorMessage(error: unknown): string {
  if (error && typeof error === 'object' && 'code' in error) {
    const e = error as { code?: string; message?: string };
    if (e.code) return mapAuthError(e.code, e.message);
  }
  if (error instanceof Error) {
    return mapAuthError('', error.message);
  }
  return i18n.t('auth.google.generic');
}

/** Completa el login si el usuario volvió de signInWithRedirect */
export async function completeGoogleRedirectSignIn(): Promise<UserCredential | null> {
  try {
    return await getRedirectResult(auth);
  } catch (error) {
    throw new Error(getAuthErrorMessage(error));
  }
}

/**
 * Google: redirección en móvil/PWA (popups suelen fallar).
 * Popup solo en escritorio.
 */
export async function signInWithGoogle(): Promise<'popup' | 'redirect'> {
  const provider = createGoogleProvider();

  if (shouldUseGoogleRedirect()) {
    await signInWithRedirect(auth, provider);
    return 'redirect';
  }

  try {
    await signInWithPopup(auth, provider);
    return 'popup';
  } catch (error: unknown) {
    const code =
      error && typeof error === 'object' && 'code' in error
        ? String((error as { code?: string }).code)
        : '';

    if (code === 'auth/popup-closed-by-user') {
      throw new Error(mapAuthError(code));
    }

    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/cancelled-popup-request' ||
      code === 'auth/operation-not-supported-in-this-environment'
    ) {
      await signInWithRedirect(auth, provider);
      return 'redirect';
    }

    throw new Error(getAuthErrorMessage(error));
  }
}
