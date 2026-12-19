import * as admin from 'firebase-admin';
import { REFERRAL_FIRST_PURCHASE_DISCOUNT_RATE } from './config/referrals';
export { REFERRAL_FIRST_PURCHASE_DISCOUNT_RATE };
export interface ReferralFirstPurchasePromoDoc {
    uid: string;
    nickname: string;
    addedAt: number;
    addedBy: string;
}
export declare function isReferrerFirstPurchasePromoEnabled(referrerId: string, transaction?: admin.firestore.Transaction): Promise<boolean>;
/** Comprueba si un nickname de referido tiene la promo de 10% en primera compra activa (público). */
export declare const checkReferralFirstPurchasePromo: import("firebase-functions/https").CallableFunction<any, Promise<unknown>, unknown>;
export declare const getReferralFirstPurchasePromoAdmin: import("firebase-functions/https").CallableFunction<any, Promise<unknown>, unknown>;
export declare const addReferralFirstPurchasePromoUser: import("firebase-functions/https").CallableFunction<any, Promise<unknown>, unknown>;
export declare const removeReferralFirstPurchasePromoUser: import("firebase-functions/https").CallableFunction<any, Promise<unknown>, unknown>;
//# sourceMappingURL=referralFirstPurchasePromo.d.ts.map