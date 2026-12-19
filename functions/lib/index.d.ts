export { listAsicForSale, sellAsicToSystem, cancelMarketplaceListing, buyMarketplaceListing, } from './marketplace';
export { createCryptoDeposit, paykassaPaymentWebhook, getCryptoPaymentConfig, regenerateCryptoDeposit, syncCryptoDeposit, } from './cryptoDeposits';
export { getWithdrawalConfig, processPendingWithdrawals, requestWithdrawal, setWithdrawalPayout, setupWithdrawPin, syncWithdrawals, } from './withdrawals';
export { telegramPaykassaBalanceReport, telegramBalanceReportNow, telegramSimulateExamplesNow } from './telegramNotifications';
export { telegramBotWebhook } from './telegramBotWebhook';
export { claimReferralReward, linkReferralNickname } from './referrals';
export { getMyReferrals, claimReferralProductionEarnings } from './referralProductionShare';
export { purchaseMetaBot, processMetaBot, setMetaBotEnabled, syncMetaBot } from './metaBot';
export { setWorkerAvailability, listFarmJobPlayers, requestFarmJob, respondFarmJobRequest, cancelFarmJob, getFarmJobsState, runFarmJobTurn, runFarmJobAction, registerFcmToken, } from './farmJobs';
export { dispatchFarmJobReminders } from './farmJobReminders';
export { purchaseFarmSlot } from './farmSlots';
export { buySurpriseBox } from './surpriseBoxes';
export { buyShopExtra, useStormShield, useTornadoShield, useBlizzardShield, useSandstormShield } from './shopExtras';
export { deployMachineFromInventory, storeMachineInInventory, openSurpriseBox, } from './inventory';
export { buyLootRouletteSpin } from './lootRoulette';
export { checkAdminAccess, getAdminDashboard, getAdminCustodySnapshot, getAdminUserDetail, setUserAccessBlocked, setUserWithdrawalAccess, setUserMcmTransferAccess, adminRechargeMcm, adminSetUserBalance, adminAdjustUserCoupons, adminSimulateTelegramDeposit, adminSimulateTelegramWithdrawal, getLiquidityDeferredWithdrawalsAdmin, cancelLiquidityDeferredWithdrawalAdmin, setLiquidityWithdrawalSystemPauseAdmin, adminSetUserWithdrawPin, adminResetUserWithdrawPin, adminSetUserWithdrawalPayout, getDuplicateWithdrawalWalletsAdmin, getWithdrawalsHistoryAdmin, updateWithdrawalAdmin, } from './admin';
export { getNaturalDisasterAdmin, adminTriggerNaturalDisaster, adminClearNaturalDisaster, } from './naturalDisastersAdmin';
export { sendMcm } from './mcmTransfer';
export { getMachineTransferRequestsAdmin, reviewMachineTransferAdmin, } from './machineTransferAdmin';
export { syncCryptoNewsFeed, getCryptoNews } from './cryptoNewsFeed';
export { syncNftsNewsFeedCron, getNftsNews } from './nftsNewsFeed';
export { getPublicFarmByNickname } from './publicFarm';
export { getServerLeaderboard, syncGameServer } from './serverLeaderboard';
export { submitCreatorApplication, getCreatorApplicationsAdmin, updateCreatorApplicationStatus } from './creatorApplications';
export { checkReferralFirstPurchasePromo, getReferralFirstPurchasePromoAdmin, addReferralFirstPurchasePromoUser, removeReferralFirstPurchasePromoUser, } from './referralFirstPurchasePromo';
export { submitBugReport, getBugReportsAdmin, updateBugReportStatus } from './bugReports';
export { getSimPlayersAdmin, createSimPlayer, updateSimPlayer, deleteSimPlayer, bulkDeleteSimPlayers, bulkCreateSimPlayers, translateSimPlayerNickname, getServerPresence, processSimPlayers, dailyBulkHighProductionSimPlayers, } from './simPlayers';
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