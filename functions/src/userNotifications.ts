import * as admin from 'firebase-admin';

export const USER_NOTIFICATIONS_COLLECTION = 'user_notifications';

export type UserNotificationType =
  | 'referral_signup'
  | 'referral_points'
  | 'referral_coupons'
  | 'referral_reward'
  | 'deposit_credited'
  | 'withdrawal_completed'
  | 'withdrawal_failed'
  | 'marketplace_purchase'
  | 'marketplace_sale'
  | 'mcm_sent'
  | 'mcm_received'
  | 'farm_job_offer_received'
  | 'farm_job_offer_accepted'
  | 'farm_job_offer_rejected'
  | 'farm_job_cancelled'
  | 'farm_job_action_reminder';

export interface UserNotificationDoc {
  uid: string;
  type: UserNotificationType;
  read: boolean;
  createdAt: number;
  params?: Record<string, string | number | boolean | null>;
}

function getDb() {
  return admin.firestore();
}

function buildNotificationDoc(
  params: Omit<UserNotificationDoc, 'read' | 'createdAt'> & { createdAt?: number }
): UserNotificationDoc {
  return {
    uid: params.uid,
    type: params.type,
    read: false,
    createdAt: params.createdAt ?? Date.now(),
    ...(params.params ? { params: params.params } : {}),
  };
}

/** Escribe una notificación dentro de una transacción existente. */
export function queueUserNotification(
  transaction: admin.firestore.Transaction,
  params: Omit<UserNotificationDoc, 'read' | 'createdAt'> & { createdAt?: number }
): void {
  const ref = getDb().collection(USER_NOTIFICATIONS_COLLECTION).doc();
  transaction.set(ref, {
    ...buildNotificationDoc(params),
    createdAtServer: admin.firestore.FieldValue.serverTimestamp(),
  });
}

/** Crea una notificación fuera de transacción (fire-and-forget). */
export async function createUserNotification(
  params: Omit<UserNotificationDoc, 'read' | 'createdAt'> & { createdAt?: number }
): Promise<void> {
  await getDb()
    .collection(USER_NOTIFICATIONS_COLLECTION)
    .add({
      ...buildNotificationDoc(params),
      createdAtServer: admin.firestore.FieldValue.serverTimestamp(),
    });
}
