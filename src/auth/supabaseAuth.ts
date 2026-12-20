/**
 * Autenticación con Supabase Auth.
 * Reemplaza emailAuth.ts (Firebase Auth) en la migración.
 */

import { supabase } from '../config/supabase';
import i18n from '../i18n';

const MIN_PASSWORD_LENGTH = 6;

export interface SupabaseAuthUser {
  uid: string;
  email: string | null;
  displayName?: string | null;
}

function mapEmailAuthError(code: string, message?: string): string {
  switch (code) {
    case 'email_exists':
    case 'user_already_exists':
      return i18n.t('auth.email.emailInUse');
    case 'invalid_email':
      return i18n.t('auth.email.invalidEmail');
    case 'weak_password':
      return i18n.t('auth.email.weakPassword', { min: MIN_PASSWORD_LENGTH });
    case 'invalid_credentials':
    case 'invalid_login_credentials':
      return i18n.t('auth.email.wrongCredentials');
    case 'user_banned':
    case 'user_disabled':
      return i18n.t('auth.email.accountBlocked');
    case 'over_request_rate_limit':
    case 'too_many_requests':
      return i18n.t('auth.email.tooManyRequests');
    case 'email_not_confirmed':
      return i18n.t('auth.email.emailNotConfirmed');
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
): Promise<SupabaseAuthUser> {
  const validation = validateEmailPassword(email, password);
  if (validation) {
    throw new Error(validation);
  }
  try {
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
    });
    if (error) throw error;
    if (!data.user) throw new Error(i18n.t('auth.email.generic'));
    return {
      uid: data.user.id,
      email: data.user.email,
      displayName: data.user.user_metadata?.nickname ?? null,
    };
  } catch (error) {
    throw new Error(getEmailAuthErrorMessage(error));
  }
}

export async function signInWithEmailPassword(
  email: string,
  password: string
): Promise<SupabaseAuthUser> {
  const validation = validateEmailPassword(email, password);
  if (validation) {
    throw new Error(validation);
  }
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) throw error;
    if (!data.user) throw new Error(i18n.t('auth.email.generic'));
    return {
      uid: data.user.id,
      email: data.user.email,
      displayName: data.user.user_metadata?.nickname ?? null,
    };
  } catch (error) {
    throw new Error(getEmailAuthErrorMessage(error));
  }
}

export async function signOutSupabase(): Promise<void> {
  await supabase.auth.signOut();
}

/** Escucha cambios de sesión de Supabase Auth. */
export function onSupabaseAuthChange(
  callback: (user: SupabaseAuthUser | null) => void
): () => void {
  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    const user = session?.user ?? null;
    if (!user) {
      callback(null);
      return;
    }
    callback({
      uid: user.id,
      email: user.email,
      displayName: user.user_metadata?.nickname ?? null,
    });
  });
  return () => data.subscription.unsubscribe();
}

/** Obtiene el usuario actual de Supabase. */
export function getSupabaseCurrentUser(): SupabaseAuthUser | null {
  const user = supabase.auth.getUser();
  // getUser es async; usamos getSession para síncrono
  const session = supabase.auth.getSession();
  return null; // placeholder — usar onSupabaseAuthChange para estado reactivo
}
