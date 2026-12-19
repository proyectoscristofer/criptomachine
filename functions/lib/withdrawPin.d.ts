export declare const WITHDRAW_PIN_LENGTH = 6;
export declare function normalizeWithdrawPin(raw: unknown): string | null;
export declare function hashWithdrawPin(pin: string): string;
export declare function verifyWithdrawPin(pin: string, stored: string | undefined): boolean;
//# sourceMappingURL=withdrawPin.d.ts.map