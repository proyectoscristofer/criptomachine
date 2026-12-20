import { cloudFunctionsService } from './cloudFunctionsService';

const VAPID_KEY = String(import.meta.env.VITE_FIREBASE_VAPID_KEY ?? '').trim();

export type PushEnableResult =
  | { ok: true; token: string }
  | { ok: false; reason: 'unsupported' | 'no_vapid' | 'denied' | 'error' };

/**
 * Notificaciones push.
 *
 * En la migración a Supabase, FCM/Messaging de Firebase ya no está disponible.
 * Si se configura VAPID_KEY (Firebase) se conserva el flujo legacy; en caso
 * contrario se degrada a "no_vapid" sin romper el caller.
 */
export async function enablePushNotifications(): Promise<PushEnableResult> {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return { ok: false, reason: 'unsupported' };
  }
  if (!VAPID_KEY) {
    return { ok: false, reason: 'no_vapid' };
  }

  // Flujo FCM legacy — requiere Firebase Messaging.
  try {
    const { getFirebaseMessaging } = await import('../config/firebase');
    const { getToken } = await import('firebase/messaging');

    if (!('serviceWorker' in navigator)) {
      return { ok: false, reason: 'unsupported' };
    }

    const messaging = await getFirebaseMessaging();
    if (!messaging) {
      return { ok: false, reason: 'unsupported' };
    }

    const permission =
      Notification.permission === 'granted'
        ? 'granted'
        : await Notification.requestPermission();

    if (permission !== 'granted') {
      return { ok: false, reason: 'denied' };
    }

    const serviceWorkerRegistration =
      (await navigator.serviceWorker.getRegistration()) ??
      (await navigator.serviceWorker.register('/sw.js', { scope: '/' }));

    const token = await getToken(messaging, {
      vapidKey: VAPID_KEY,
      serviceWorkerRegistration,
    });
    if (!token) {
      return { ok: false, reason: 'error' };
    }

    const result = await cloudFunctionsService.registerFcmToken(token);
    if (!result.success) {
      return { ok: false, reason: 'error' };
    }

    return { ok: true, token };
  } catch {
    return { ok: false, reason: 'error' };
  }
}
