interface AdminAuth {
    uid: string;
    token: {
        email?: string;
    };
}
export declare function assertIsAdmin(auth: AdminAuth): Promise<void>;
export declare function isAdmin(auth: AdminAuth): Promise<boolean>;
export declare const checkAdminAccess: import("firebase-functions/https").CallableFunction<any, Promise<unknown>, unknown>;
export declare const getAdminDashboard: import("firebase-functions/https").CallableFunction<any, Promise<unknown>, unknown>;
export declare const getAdminCustodySnapshot: import("firebase-functions/https").CallableFunction<any, Promise<unknown>, unknown>;
export declare const getAdminUserDetail: import("firebase-functions/https").CallableFunction<any, Promise<unknown>, unknown>;
export declare const setUserAccessBlocked: import("firebase-functions/https").CallableFunction<any, Promise<unknown>, unknown>;
export declare const setUserWithdrawalAccess: import("firebase-functions/https").CallableFunction<any, Promise<unknown>, unknown>;
export declare const setUserMcmTransferAccess: import("firebase-functions/https").CallableFunction<any, Promise<unknown>, unknown>;
export declare const adminRechargeMcm: import("firebase-functions/https").CallableFunction<any, Promise<unknown>, unknown>;
export declare const adminSetUserBalance: import("firebase-functions/https").CallableFunction<any, Promise<unknown>, unknown>;
export declare const adminAdjustUserCoupons: import("firebase-functions/https").CallableFunction<any, Promise<unknown>, unknown>;
export declare const adminSimulateTelegramDeposit: import("firebase-functions/https").CallableFunction<any, Promise<unknown>, unknown>;
export declare const adminSimulateTelegramWithdrawal: import("firebase-functions/https").CallableFunction<any, Promise<unknown>, unknown>;
export declare const getLiquidityDeferredWithdrawalsAdmin: import("firebase-functions/https").CallableFunction<any, Promise<unknown>, unknown>;
export declare const cancelLiquidityDeferredWithdrawalAdmin: import("firebase-functions/https").CallableFunction<any, Promise<unknown>, unknown>;
export declare const setLiquidityWithdrawalSystemPauseAdmin: import("firebase-functions/https").CallableFunction<any, Promise<unknown>, unknown>;
export declare const adminSetUserWithdrawPin: import("firebase-functions/https").CallableFunction<any, Promise<unknown>, unknown>;
export declare const adminResetUserWithdrawPin: import("firebase-functions/https").CallableFunction<any, Promise<unknown>, unknown>;
export declare const adminSetUserWithdrawalPayout: import("firebase-functions/https").CallableFunction<any, Promise<unknown>, unknown>;
export declare const getDuplicateWithdrawalWalletsAdmin: import("firebase-functions/https").CallableFunction<any, Promise<unknown>, unknown>;
export declare const getWithdrawalsHistoryAdmin: import("firebase-functions/https").CallableFunction<any, Promise<unknown>, unknown>;
export declare const updateWithdrawalAdmin: import("firebase-functions/https").CallableFunction<any, Promise<unknown>, unknown>;
export {};
//# sourceMappingURL=admin.d.ts.map