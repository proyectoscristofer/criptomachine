export declare const META_BOT_DAILY_FEE_RATE = 0.05;
export declare const META_BOT_PERMANENT_EXPIRY = 9999999999999;
export declare const ONE_DAY_MS: number;
export declare function calcMetaBotDailyFee(totalProduction: number): number;
export declare function isMetaBotActive(expiresAt: number | undefined | null, now?: number): boolean;
export declare function isMetaBotEnabled(enabled: boolean | undefined | null): boolean;
//# sourceMappingURL=metaBot.d.ts.map