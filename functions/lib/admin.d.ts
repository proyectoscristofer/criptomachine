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
export declare const getAdminUserDetail: import("firebase-functions/https").CallableFunction<any, Promise<unknown>, unknown>;
export declare const setUserAccessBlocked: import("firebase-functions/https").CallableFunction<any, Promise<unknown>, unknown>;
export declare const adminRechargeMcm: import("firebase-functions/https").CallableFunction<any, Promise<unknown>, unknown>;
export {};
//# sourceMappingURL=admin.d.ts.map