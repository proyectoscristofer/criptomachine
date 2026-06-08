/** 1 MCM = 1 USD */
export declare const MIN_WITHDRAW_MCM = 20;
export declare const MAX_WITHDRAW_MCM = 50000;
export declare const WITHDRAW_FEE_RATE = 0.1;
/** Tiempo hasta marcar el retiro como procesado */
export declare const WITHDRAW_PROCESSING_MS: number;
export declare function calcWithdrawFee(amountMcm: number): number;
export declare function calcWithdrawNet(amountMcm: number): number;
//# sourceMappingURL=withdrawConfig.d.ts.map