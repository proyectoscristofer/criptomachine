export interface SubmitBugReportRequest {
    description?: string;
    telegram?: string;
    locale?: string;
    page?: string;
    userAgent?: string;
    /** Honeypot — debe estar vacío */
    website?: string;
    /** @deprecated Usar telegram */
    email?: string;
}
export declare const submitBugReport: import("firebase-functions/https").CallableFunction<any, Promise<unknown>, unknown>;
export type BugReportStatus = 'pending' | 'reviewed' | 'resolved' | 'dismissed';
export declare const getBugReportsAdmin: import("firebase-functions/https").CallableFunction<any, Promise<unknown>, unknown>;
export declare const updateBugReportStatus: import("firebase-functions/https").CallableFunction<any, Promise<unknown>, unknown>;
//# sourceMappingURL=bugReports.d.ts.map