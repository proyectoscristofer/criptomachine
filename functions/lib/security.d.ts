export type AdminAction = 'checkAdminAccess' | 'getAdminDashboard' | 'getAdminUserDetail' | 'setUserAccessBlocked' | 'adminRechargeMcm' | 'getSimPlayersAdmin' | 'createSimPlayer' | 'updateSimPlayer' | 'deleteSimPlayer' | 'bulkCreateSimPlayers' | 'translateSimPlayerNickname';
export type PublicAction = 'getPublicFarmByNickname';
export type OpenAction = 'getServerPresence';
export type EconomyAction = 'buyAsic' | 'repairAsic' | 'resumeMining' | 'payEnergy' | 'claimRewards' | 'fuseMachines' | 'transferAsic' | 'listAsicForSale' | 'sellAsicToSystem' | 'cancelMarketplaceListing' | 'buyMarketplaceListing' | 'createCryptoDeposit' | 'syncCryptoDeposit' | 'requestWithdrawal' | 'syncWithdrawals' | 'getWithdrawalConfig' | 'purchaseMetaBot' | 'syncMetaBot' | 'setMetaBotEnabled' | 'purchaseFarmSlot' | 'buySurpriseBox' | 'claimReferralReward';
interface ASICLike {
    id: string;
    type: string;
    status: string;
    production: number;
    energyCost: number;
}
interface MachineConfigLike {
    production: number;
    energyCost: number;
}
export declare function round2(n: number): number;
/** Límite de llamadas admin por UID */
export declare function enforceAdminRateLimit(uid: string, action: AdminAction): Promise<void>;
/** Límite de búsquedas públicas (visitas de granja, etc.) */
export declare function enforcePublicRateLimit(uid: string, action: PublicAction): Promise<void>;
/** Límite de llamadas abiertas (sin auth) por clave e IP */
export declare function enforceOpenRateLimit(key: string, action: OpenAction): Promise<void>;
/** Límite de llamadas por usuario y acción (anti-spam / anti-bot básico) */
export declare function enforceRateLimit(uid: string, action: EconomyAction): Promise<void>;
/** Comprueba IDs únicos y stats dentro de límites de catálogo */
export declare function assertFarmIntegrity(asics: ASICLike[], configs: Record<string, MachineConfigLike>): void;
export declare function recalcFarmTotalsFromAsics(asics: ASICLike[]): {
    totalProduction: number;
    totalEnergyCost: number;
};
export declare function assertBalance(balance: number): void;
interface TxResponse {
    success?: boolean;
    message?: string;
    data?: Record<string, unknown>;
}
/** Bitácora append-only para auditoría y detección de trampas */
export declare function logEconomyEvent(uid: string, action: EconomyAction, result: TxResponse, requestData?: unknown): Promise<void>;
export {};
//# sourceMappingURL=security.d.ts.map