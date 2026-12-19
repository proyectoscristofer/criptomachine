import { getToken } from 'firebase/messaging';
import { getFirebaseMessaging } from '../config/firebase';
import { cloudFunctionsService } from './cloudFunctionsService';

const VAPID_KEY = String(import.meta.env.VITE_FIREBASE_VAPID_KEY ?? '').trim();

export type PushEnableResult =
  | { ok: true; token: string }
  | { ok: false; reason: 'unsupported' | 'no_vapid' | 'denied' | 'error' };

/**
 * Request notification permission, obtain an FCM web token, and register it
 * with the backend. Graceful no-op when messaging or VAPID key is unavailable.
 */
export async function enablePushNotifications(): Promise<PushEnableResult> {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return { ok: false, reason: 'unsupported' };
  }
  if (!VAPID_KEY) {
    return { ok: false, reason: 'no_vapid' };
  }
  if (!('serviceWorker' in navigator)) {
    return { ok: false, reason: 'unsupported' };
  }

  try {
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
