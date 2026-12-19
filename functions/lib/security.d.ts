export type AdminAction = 'checkAdminAccess' | 'getAdminDashboard' | 'getAdminCustodySnapshot' | 'getAdminUserDetail' | 'setUserAccessBlocked' | 'setUserWithdrawalAccess' | 'setUserMcmTransferAccess' | 'adminRechargeMcm' | 'adminSetUserBalance' | 'adminAdjustUserCoupons' | 'adminSimulateTelegramDeposit' | 'adminSimulateTelegramWithdrawal' | 'getSimPlayersAdmin' | 'createSimPlayer' | 'updateSimPlayer' | 'deleteSimPlayer' | 'bulkDeleteSimPlayers' | 'bulkCreateSimPlayers' | 'translateSimPlayerNickname' | 'getCreatorApplicationsAdmin' | 'updateCreatorApplicationStatus' | 'getReferralFirstPurchasePromoAdmin' | 'addReferralFirstPurchasePromoUser' | 'removeReferralFirstPurchasePromoUser' | 'getBugReportsAdmin' | 'updateBugReportStatus' | 'getLiquidityDeferredWithdrawalsAdmin' | 'cancelLiquidityDeferredWithdrawalAdmin' | 'setLiquidityWithdrawalSystemPauseAdmin' | 'getNaturalDisasterAdmin' | 'adminTriggerNaturalDisaster' | 'adminClearNaturalDisaster' | 'adminSetUserWithdrawPin' | 'adminResetUserWithdrawPin' | 'adminSetUserWithdrawalPayout' | 'getDuplicateWithdrawalWalletsAdmin' | 'getMachineTransferRequestsAdmin' | 'reviewMachineTransferAdmin' | 'getWithdrawalsHistoryAdmin' | 'updateWithdrawalAdmin';
export type PublicAction = 'getPublicFarmByNickname';
export type OpenAction = 'getServerPresence' | 'submitCreatorApplication' | 'submitBugReport';
export type EconomyAction = 'buyAsic' | 'repairAsic' | 'resumeMining' | 'payEnergy' | 'claimRewards' | 'fuseMachines' | 'transferAsic' | 'listAsicForSale' | 'sellAsicToSystem' | 'cancelMarketplaceListing' | 'buyMarketplaceListing' | 'createCryptoDeposit' | 'regenerateCryptoDeposit' | 'syncCryptoDeposit' | 'requestWithdrawal' | 'syncWithdrawals' | 'getWithdrawalConfig' | 'purchaseMetaBot' | 'syncMetaBot' | 'setMetaBotEnabled' | 'purchaseFarmSlot' | 'buySurpriseBox' | 'buyShopExtra' | 'useStormShield' | 'useTornadoShield' | 'useBlizzardShield' | 'useSandstormShield' | 'openSurpriseBox' | 'deployMachineFromInventory' | 'storeMachineInInventory' | 'buyLootRouletteSpin' | 'claimReferralReward' | 'claimReferralProductionEarnings' | 'sendMcm' | 'setWorkerAvailability' | 'requestFarmJob' | 'respondFarmJobRequest' | 'cancelFarmJob' | 'runFarmJobTurn' | 'runFarmJobAction';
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