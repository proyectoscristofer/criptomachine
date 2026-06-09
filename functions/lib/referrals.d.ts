import * as admin from 'firebase-admin';
export declare function normalizeReferralNickname(code: string): string | null;
interface BuyerForReferral {
    nickname?: string;
    hasRecharged?: boolean;
    referralFirstMachineCouponRewardGranted?: boolean;
}
export interface FirstMachineReferralResult {
    linkedReferrerId?: string;
    couponsGranted?: number;
    pointsGranted?: number;
}
/** Otorga puntos y cupones al referidor en la primera compra de máquina del referido. */
export declare function buildReferrerNicknameQuery(referrerNickname: string): admin.firestore.Query<admin.firestore.DocumentData, admin.firestore.DocumentData>;
export declare function applyFirstMachineReferralRewards(transaction: admin.firestore.Transaction, opts: {
    buyerUid: string;
    buyer: BuyerForReferral;
    isFirstMachine: boolean;
    referralCode?: string;
    userUpdates: Record<string, unknown>;
    /** Preloaded in buyAsic so all transaction reads happen before writes. */
    referrerSnap?: admin.firestore.QuerySnapshot;
}): Promise<FirstMachineReferralResult>;
export declare const claimReferralReward: import("firebase-functions/https").CallableFunction<any, Promise<{
    success?: boolean;
    data?: Record<string, unknown>;
}>, unknown>;
export {};
//# sourceMappingURL=referrals.d.ts.map