/** Antigüedad mínima de cuenta para enviar MCM a otros jugadores (3 meses ≈ 90 días). */
export declare const MCM_TRANSFER_MIN_ACCOUNT_AGE_DAYS = 90;
export declare const MCM_TRANSFER_MIN_ACCOUNT_AGE_MS: number;
export declare const MCM_TRANSFER_MIN_AMOUNT = 1;
export declare const MCM_TRANSFER_MAX_AMOUNT = 100000;
export declare function roundMcm(value: number): number;
export declare function getMcmTransferUnlockAt(createdAt: number | undefined | null): number | null;
export declare function getMcmTransferEligibility(createdAt: number | undefined | null, options?: {
    bypassAgeLock?: boolean;
}, now?: number): {
    allowed: boolean;
    unlockAt: number | null;
    daysRemaining: number;
};
//# sourceMappingURL=mcmTransfer.d.ts.map