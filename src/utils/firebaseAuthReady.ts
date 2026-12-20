import i18n from '../i18n';
import { supabase } from '../config/supabase';

const AUTH_READY_MAX_ATTEMPTS = 8;
const AUTH_READY_DELAY_MS = 150;

/** Espera a que la sesión de Supabase Auth esté lista antes de Edge Functions. */
export async function waitForAuthToken(_forceRefresh = false, expectedUid?: string): Promise<void> {
  for (let attempt = 0; attempt < AUTH_READY_MAX_ATTEMPTS; attempt++) {
    const { data } = await supabase.auth.getSession();
    const user = data.session?.user;
    if (user && (!expectedUid || user.id === expectedUid)) {
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, AUTH_READY_DELAY_MS));
  }
  if (expectedUid) {
    throw new Error(i18n.t('auth.context.sessionExpired'));
  }
}
