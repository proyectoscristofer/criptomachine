import * as admin from 'firebase-admin';
export interface ReferralRelation {
    referrerId: string;
    referredUid: string;
    referredNickname: string;
    linkedAt: number;
    expiresAt: number;
    lastAccrualAt: number;
    pendingMcm: number;
    totalAccruedMcm: number;
}
export interface ReferralMemberSummary {
    referredUid: string;
    nickname: string;
    dailyProduction: number;
    pendingMcm: number;
    totalAccruedMcm: number;
    linkedAt: number;
    expiresAt: number;
    active: boolean;
    dailyShareEstimate: number;
    daysRemaining: number;
}
export declare function referralRelationDocId(referrerId: string, referredUid: string): string;
export declare function referralRelationRef(referrerId: string, referredUid: string): admin.firestore.DocumentReference<admin.firestore.DocumentData, admin.firestore.DocumentData>;
export declare function buildInitialReferralRelation(opts: {
    referrerId: string;
    referredUid: string;
    referredNickname?: string;
    linkedAt?: number;
}): ReferralRelation;
export declare function applyReferralProductionAccrual(relation: ReferralRelation, dailyProduction: number, now: number): {
    relation: ReferralRelation;
    accrualAdded: number;
};
export declare function ensureReferralRelationDoc(opts: {
    referrerId: string;
    referredUid: string;
    referredNickname?: string;
    linkedAt?: number;
}): Promise<void>;
export declare function syncReferrerRelations(referrerId: string): Promise<ReferralMemberSummary[]>;
export declare const getMyReferrals: import("firebase-functions/https").CallableFunction<any, Promise<unknown>, unknown>;
export declare const claimReferralProductionEarnings: import("firebase-functions/https").CallableFunction<any, Promise<{
    success?: boolean;
    data?: Record<string, unknown>;
}>, unknown>;
//# sourceMappingURL=referralProductionShare.d.ts.map