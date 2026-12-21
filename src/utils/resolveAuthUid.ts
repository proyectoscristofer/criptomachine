import i18n from '../i18n';
import { supabase } from '../config/supabase';
import { waitForAuthToken } from './firebaseAuthReady';

/** Espera a que Supabase Auth tenga usuario (restaura sesión en PWA) */
export async function resolveAuthUid(hintUid?: string): Promise<string> {
  const { data } = await supabase.auth.getSession();
  const user = data.session?.user;
  if (user?.id) {
    await waitForAuthToken(true, user.id);
    return user.id;
  }

  if (!hintUid) {
    throw new Error(i18n.t('errors.firestore.unauthenticated'));
  }

  return new Promise((resolve, reject) => {
    const timeout = window.setTimeout(() => {
      unsubscribe();
      reject(new Error(i18n.t('errors.firestore.unauthenticated')));
    }, 8000);

    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      const u = session?.user;
      if (!u?.id) return;
      window.clearTimeout(timeout);
      unsubscribe();
      void waitForAuthToken(true, u.id).then(() => resolve(u.id));
    });
    const unsubscribe = () => data.subscription.unsubscribe();
  });
}
