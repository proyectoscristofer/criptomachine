export interface SubmitCreatorApplicationRequest {
    email?: string;
    telegram?: string;
    youtubeChannel?: string;
    tiktokChannel?: string;
    pitch?: string;
    locale?: string;
    website?: string;
}
export declare const submitCreatorApplication: import("firebase-functions/https").CallableFunction<any, Promise<unknown>, unknown>;
export declare const getCreatorApplicationsAdmin: import("firebase-functions/https").CallableFunction<any, Promise<unknown>, unknown>;
export declare const updateCreatorApplicationStatus: import("firebase-functions/https").CallableFunction<any, Promise<unknown>, unknown>;
//# sourceMappingURL=creatorApplications.d.ts.map