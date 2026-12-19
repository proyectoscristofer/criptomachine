import * as admin from 'firebase-admin';
export declare const USER_NOTIFICATIONS_COLLECTION = "user_notifications";
export type UserNotificationType = 'referral_signup' | 'referral_points' | 'referral_coupons' | 'referral_reward' | 'deposit_credited' | 'withdrawal_completed' | 'withdrawal_failed' | 'marketplace_purchase' | 'marketplace_sale' | 'mcm_sent' | 'mcm_received' | 'farm_job_offer_received' | 'farm_job_offer_accepted' | 'farm_job_offer_rejected' | 'farm_job_cancelled' | 'farm_job_action_reminder';
export interface UserNotificationDoc {
    uid: string;
    type: UserNotificationType;
    read: boolean;
    createdAt: number;
    params?: Record<string, string | number | boolean | null>;
}
/** Escribe una notificación dentro de una transacción existente. */
export declare function queueUserNotification(transaction: admin.firestore.Transaction, params: Omit<UserNotificationDoc, 'read' | 'createdAt'> & {
    createdAt?: number;
}): void;
/** Crea una notificación fuera de transacción (fire-and-forget). */
export declare function createUserNotification(params: Omit<UserNotificationDoc, 'read' | 'createdAt'> & {
    createdAt?: number;
}): Promise<void>;
//# sourceMappingURL=userNotifications.d.ts.map