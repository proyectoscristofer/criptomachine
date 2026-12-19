export interface ServerLeaderboardEntry {
    rank: number;
    nickname: string;
    isSim: boolean;
    totalProduction: number;
    machineCount: number;
    metaBotActive: boolean;
}
export declare const syncGameServer: import("firebase-functions/https").CallableFunction<any, Promise<unknown>, unknown>;
export declare const getServerLeaderboard: import("firebase-functions/https").CallableFunction<any, Promise<unknown>, unknown>;
//# sourceMappingURL=serverLeaderboard.d.ts.map