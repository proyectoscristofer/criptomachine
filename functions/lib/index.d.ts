export { listAsicForSale, sellAsicToSystem, cancelMarketplaceListing, buyMarketplaceListing, } from './marketplace';
export { createCryptoDeposit, getCryptoPaymentConfig, nowPaymentsWebhook, syncCryptoDeposit, } from './cryptoDeposits';
export { getWithdrawalConfig, processPendingWithdrawals, requestWithdrawal, setWithdrawalPayout, syncWithdrawals, } from './withdrawals';
export { nowPaymentsPayoutWebhook } from './withdrawalPayouts';
export { claimReferralReward } from './referrals';
export { purchaseMetaBot, processMetaBot, setMetaBotEnabled, syncMetaBot } from './metaBot';
export { purchaseFarmSlot } from './farmSlots';
export { buySurpriseBox } from './surpriseBoxes';
export { checkAdminAccess, getAdminDashboard, getAdminUserDetail, setUserAccessBlocked, adminRechargeMcm, } from './admin';
export { getPublicFarmByNickname } from './publicFarm';
export { getSimPlayersAdmin, createSimPlayer, updateSimPlayer, deleteSimPlayer, bulkCreateSimPlayers, translateSimPlayerNickname, getServerPresence, processSimPlayers, } from './simPlayers';
export declare const buyAsic: import("firebase-functions/https").CallableFunction<any, Promise<{
    success?: boolean;
    data?: Record<string, unknown>;
}>, unknown>;
export declare const repairAsic: import("firebase-functions/https").CallableFunction<any, Promise<{
    success?: boolean;
    data?: Record<string, unknown>;
}>, unknown>;
export declare const resumeMining: import("firebase-functions/https").CallableFunction<any, Promise<{
    success?: boolean;
    data?: Record<string, unknown>;
}>, unknown>;
export declare const payEnergy: import("firebase-functions/https").CallableFunction<any, Promise<{
    success?: boolean;
    data?: Record<string, unknown>;
}>, unknown>;
export declare const claimRewards: import("firebase-functions/https").CallableFunction<any, Promise<{
    success?: boolean;
    data?: Record<string, unknown>;
}>, unknown>;
export declare const initializeUser: import("firebase-functions/https").CallableFunction<any, Promise<unknown>, unknown>;
export declare const fuseMachines: import("firebase-functions/https").CallableFunction<any, Promise<{
    success?: boolean;
    data?: Record<string, unknown>;
}>, unknown>;
export declare const transferAsic: import("firebase-functions/https").CallableFunction<any, Promise<{
    success?: boolean;
    data?: Record<string, unknown>;
}>, unknown>;
export declare const completeUserProfile: import("firebase-functions/https").CallableFunction<any, Promise<unknown>, unknown>;
export declare const completeTutorial: import("firebase-functions/https").CallableFunction<any, Promise<unknown>, unknown>;
//# sourceMappingURL=index.d.ts.map