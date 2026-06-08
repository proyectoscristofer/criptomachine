import i18n from '../i18n';
import { auth } from '../config/firebase';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  type UserCredential,
} from 'firebase/auth';

const MIN_PASSWORD_LENGTH = 6;

function mapEmailAuthError(code: string, message?: string): string {
  switch (code) {
    case 'auth/email-already-in-use':
      return i18n.t('auth.email.emailInUse');
    case 'auth/invalid-email':
      return i18n.t('auth.email.invalidEmail');
    case 'auth/weak-password':
      return i18n.t('auth.email.weakPassword', { min: MIN_PASSWORD_LENGTH });
    case 'auth/user-not-found':
    case 'auth/invalid-credential':
      return i18n.t('auth.email.wrongCredentials');
    case 'auth/wrong-password':
      return i18n.t('auth.email.wrongPassword');
    case 'auth/user-disabled':
      return i18n.t('auth.email.accountBlocked');
    case 'auth/too-many-requests':
      return i18n.t('auth.email.tooManyRequests');
    case 'auth/operation-not-allowed':
      return i18n.t('auth.email.operationNotAllowed');
    case 'auth/network-request-failed':
      return i18n.t('auth.email.networkFailed');
    default:
      return message || i18n.t('auth.email.generic');
  }
}

export function getEmailAuthErrorMessage(error: unknown): string {
  if (error && typeof error === 'object' && 'code' in error) {
    const e = error as { code?: string; message?: string };
    if (e.code) return mapEmailAuthError(e.code, e.message);
  }
  if (error instanceof Error) return error.message;
  return i18n.t('auth.email.generic');
}

export function validateEmailPassword(
  email: string,
  password: string,
  confirmPassword?: string
): string | null {
  const trimmed = email.trim();
  if (!trimmed || !trimmed.includes('@')) {
    return i18n.t('auth.email.invalidEmailInput');
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return i18n.t('auth.email.passwordMin', { min: MIN_PASSWORD_LENGTH });
  }
  if (confirmPassword !== undefined && password !== confirmPassword) {
    return i18n.t('auth.email.passwordsMismatch');
  }
  return null;
}

export async function registerWithEmailPassword(
  email: string,
  password: string
): Promise<UserCredential> {
  const validation = validateEmailPassword(email, password);
  if (validation) {
    throw new Error(validation);
  }
  try {
    return await createUserWithEmailAndPassword(auth, email.trim(), password);
  } catch (error) {
    throw new Error(getEmailAuthErrorMessage(error));
  }
}

export async function signInWithEmailPassword(
  email: string,
  password: string
): Promise<UserCredential> {
  const validation = validateEmailPassword(email, password);
  if (validation) {
    throw new Error(validation);
  }
  try {
    return await signInWithEmailAndPassword(auth, email.trim(), password);
  } catch (error) {
    throw new Error(getEmailAuthErrorMessage(error));
  }
}
