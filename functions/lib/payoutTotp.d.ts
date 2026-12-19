/** Decodifica secreto Base32 (Google Authenticator / NOWPayments payouts). */
export declare function decodeBase32Secret(input: string): Buffer | null;
/** TOTP RFC 6238 (SHA-1, 30 s) — compatible con secretos cortos de autenticador (80 bit). */
export declare function generateTotpCodeFromBase32(secretBase32: string, stepSec?: number, digits?: number): string | null;
export declare function canGenerateTotpFromBase32(secretBase32: string): boolean;
//# sourceMappingURL=payoutTotp.d.ts.map