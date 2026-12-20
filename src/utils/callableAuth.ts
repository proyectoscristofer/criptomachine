import i18n from '../i18n';
import { supabase } from '../config/supabase';
import { waitForAuthToken } from './firebaseAuthReady';

/** Garantiza sesión Supabase Auth antes de invocar Edge Functions */
export async function ensureCallableAuth(): Promise<string> {
  const { data } = await supabase.auth.getSession();
  const user = data.session?.user;

  if (!user) {
    throw new Error(i18n.t('errors.server.mustAuthenticate'));
  }

  await waitForAuthToken(true, user.id);
  return user.id;
}
