import { isFirebaseConfigured } from './firebase';

/** App Check (reCAPTCHA v3). Activar con VITE_RECAPTCHA_SITE_KEY en .env.local */
export async function initAppCheckIfConfigured(): Promise<void> {
  const siteKey = import.meta.env.VITE_RECAPTCHA_SITE_KEY as string | undefined;
  if (!siteKey?.trim() || !isFirebaseConfigured()) return;

  const { app } = await import('./firebase');
  const { initializeAppCheck, ReCaptchaV3Provider } = await import('firebase/app-check');

  if (import.meta.env.DEV && import.meta.env.VITE_APP_CHECK_DEBUG === 'true') {
    (self as unknown as { FIREBASE_APPCHECK_DEBUG_TOKEN?: boolean }).FIREBASE_APPCHECK_DEBUG_TOKEN =
      true;
  }

  initializeAppCheck(app, {
    provider: new ReCaptchaV3Provider(siteKey.trim()),
    isTokenAutoRefreshEnabled: true,
  });
}
