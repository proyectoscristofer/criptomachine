"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAdminDashboard = exports.checkAdminAccess = exports.buyLootRouletteSpin = exports.openSurpriseBox = exports.storeMachineInInventory = exports.deployMachineFromInventory = exports.useSandstormShield = exports.useBlizzardShield = exports.useTornadoShield = exports.useStormShield = exports.buyShopExtra = exports.buySurpriseBox = exports.purchaseFarmSlot = exports.dispatchFarmJobReminders = exports.registerFcmToken = exports.runFarmJobAction = exports.runFarmJobTurn = exports.getFarmJobsState = exports.cancelFarmJob = exports.respondFarmJobRequest = exports.requestFarmJob = exports.listFarmJobPlayers = exports.setWorkerAvailability = exports.syncMetaBot = exports.setMetaBotEnabled = exports.processMetaBot = exports.purchaseMetaBot = exports.claimReferralProductionEarnings = exports.getMyReferrals = exports.linkReferralNickname = exports.claimReferralReward = exports.telegramBotWebhook = exports.telegramSimulateExamplesNow = exports.telegramBalanceReportNow = exports.telegramPaykassaBalanceReport = exports.syncWithdrawals = exports.setupWithdrawPin = exports.setWithdrawalPayout = exports.requestWithdrawal = exports.processPendingWithdrawals = exports.getWithdrawalConfig = exports.syncCryptoDeposit = exports.regenerateCryptoDeposit = exports.getCryptoPaymentConfig = exports.paykassaPaymentWebhook = exports.createCryptoDeposit = exports.buyMarketplaceListing = exports.cancelMarketplaceListing = exports.sellAsicToSystem = exports.listAsicForSale = void 0;
exports.getServerPresence = exports.translateSimPlayerNickname = exports.bulkCreateSimPlayers = exports.bulkDeleteSimPlayers = exports.deleteSimPlayer = exports.updateSimPlayer = exports.createSimPlayer = exports.getSimPlayersAdmin = exports.updateBugReportStatus = exports.getBugReportsAdmin = exports.submitBugReport = exports.removeReferralFirstPurchasePromoUser = exports.addReferralFirstPurchasePromoUser = exports.getReferralFirstPurchasePromoAdmin = exports.checkReferralFirstPurchasePromo = exports.updateCreatorApplicationStatus = exports.getCreatorApplicationsAdmin = exports.submitCreatorApplication = exports.syncGameServer = exports.getServerLeaderboard = exports.getPublicFarmByNickname = exports.getNftsNews = exports.syncNftsNewsFeedCron = exports.getCryptoNews = exports.syncCryptoNewsFeed = exports.reviewMachineTransferAdmin = exports.getMachineTransferRequestsAdmin = exports.sendMcm = exports.adminClearNaturalDisaster = exports.adminTriggerNaturalDisaster = exports.getNaturalDisasterAdmin = exports.updateWithdrawalAdmin = exports.getWithdrawalsHistoryAdmin = exports.getDuplicateWithdrawalWalletsAdmin = exports.adminSetUserWithdrawalPayout = exports.adminResetUserWithdrawPin = exports.adminSetUserWithdrawPin = exports.setLiquidityWithdrawalSystemPauseAdmin = exports.cancelLiquidityDeferredWithdrawalAdmin = exports.getLiquidityDeferredWithdrawalsAdmin = exports.adminSimulateTelegramWithdrawal = exports.adminSimulateTelegramDeposit = exports.adminAdjustUserCoupons = exports.adminSetUserBalance = exports.adminRechargeMcm = exports.setUserMcmTransferAccess = exports.setUserWithdrawalAccess = exports.setUserAccessBlocked = exports.getAdminUserDetail = exports.getAdminCustodySnapshot = void 0;
exports.completeTutorial = exports.completeUserProfile = exports.transferAsic = exports.fuseMachines = exports.initializeUser = exports.claimRewards = exports.payEnergy = exports.resumeMining = exports.repairAsic = exports.buyAsic = exports.dailyBulkHighProductionSimPlayers = exports.processSimPlayers = void 0;
const logger_1 = require("firebase-functions/logger");
const callable_1 = require("./callable");
const security_1 = require("./security");
const telegramNotifications_1 = require("./telegramNotifications");
const telegram_1 = require("./telegram");
const naturalDisasters_1 = require("./naturalDisasters");
var marketplace_1 = require("./marketplace");
Object.defineProperty(exports, "listAsicForSale", { enumerable: true, get: function () { return marketplace_1.listAsicForSale; } });
Object.defineProperty(exports, "sellAsicToSystem", { enumerable: true, get: function () { return marketplace_1.sellAsicToSystem; } });
Object.defineProperty(exports, "cancelMarketplaceListing", { enumerable: true, get: function () { return marketplace_1.cancelMarketplaceListing; } });
Object.defineProperty(exports, "buyMarketplaceListing", { enumerable: true, get: function () { return marketplace_1.buyMarketplaceListing; } });
var cryptoDeposits_1 = require("./cryptoDeposits");
Object.defineProperty(exports, "createCryptoDeposit", { enumerable: true, get: function () { return cryptoDeposits_1.createCryptoDeposit; } });
Object.defineProperty(exports, "paykassaPaymentWebhook", { enumerable: true, get: function () { return cryptoDeposits_1.paykassaPaymentWebhook; } });
Object.defineProperty(exports, "getCryptoPaymentConfig", { enumerable: true, get: function () { return cryptoDeposits_1.getCryptoPaymentConfig; } });
Object.defineProperty(exports, "regenerateCryptoDeposit", { enumerable: true, get: function () { return cryptoDeposits_1.regenerateCryptoDeposit; } });
Object.defineProperty(exports, "syncCryptoDeposit", { enumerable: true, get: function () { return cryptoDeposits_1.syncCryptoDeposit; } });
var withdrawals_1 = require("./withdrawals");
Object.defineProperty(exports, "getWithdrawalConfig", { enumerable: true, get: function () { return withdrawals_1.getWithdrawalConfig; } });
Object.defineProperty(exports, "processPendingWithdrawals", { enumerable: true, get: function () { return withdrawals_1.processPendingWithdrawals; } });
Object.defineProperty(exports, "requestWithdrawal", { enumerable: true, get: function () { return withdrawals_1.requestWithdrawal; } });
Object.defineProperty(exports, "setWithdrawalPayout", { enumerable: true, get: function () { return withdrawals_1.setWithdrawalPayout; } });
Object.defineProperty(exports, "setupWithdrawPin", { enumerable: true, get: function () { return withdrawals_1.setupWithdrawPin; } });
Object.defineProperty(exports, "syncWithdrawals", { enumerable: true, get: function () { return withdrawals_1.syncWithdrawals; } });
var telegramNotifications_2 = require("./telegramNotifications");
Object.defineProperty(exports, "telegramPaykassaBalanceReport", { enumerable: true, get: function () { return telegramNotifications_2.telegramPaykassaBalanceReport; } });
Object.defineProperty(exports, "telegramBalanceReportNow", { enumerable: true, get: function () { return telegramNotifications_2.telegramBalanceReportNow; } });
Object.defineProperty(exports, "telegramSimulateExamplesNow", { enumerable: true, get: function () { return telegramNotifications_2.telegramSimulateExamplesNow; } });
var telegramBotWebhook_1 = require("./telegramBotWebhook");
Object.defineProperty(exports, "telegramBotWebhook", { enumerable: true, get: function () { return telegramBotWebhook_1.telegramBotWebhook; } });
var referrals_1 = require("./referrals");
Object.defineProperty(exports, "claimReferralReward", { enumerable: true, get: function () { return referrals_1.claimReferralReward; } });
Object.defineProperty(exports, "linkReferralNickname", { enumerable: true, get: function () { return referrals_1.linkReferralNickname; } });
var referralProductionShare_1 = require("./referralProductionShare");
Object.defineProperty(exports, "getMyReferrals", { enumerable: true, get: function () { return referralProductionShare_1.getMyReferrals; } });
Object.defineProperty(exports, "claimReferralProductionEarnings", { enumerable: true, get: function () { return referralProductionShare_1.claimReferralProductionEarnings; } });
var metaBot_1 = require("./metaBot");
Object.defineProperty(exports, "purchaseMetaBot", { enumerable: true, get: function () { return metaBot_1.purchaseMetaBot; } });
Object.defineProperty(exports, "processMetaBot", { enumerable: true, get: function () { return metaBot_1.processMetaBot; } });
Object.defineProperty(exports, "setMetaBotEnabled", { enumerable: true, get: function () { return metaBot_1.setMetaBotEnabled; } });
Object.defineProperty(exports, "syncMetaBot", { enumerable: true, get: function () { return metaBot_1.syncMetaBot; } });
var farmJobs_1 = require("./farmJobs");
Object.defineProperty(exports, "setWorkerAvailability", { enumerable: true, get: function () { return farmJobs_1.setWorkerAvailability; } });
Object.defineProperty(exports, "listFarmJobPlayers", { enumerable: true, get: function () { return farmJobs_1.listFarmJobPlayers; } });
Object.defineProperty(exports, "requestFarmJob", { enumerable: true, get: function () { return farmJobs_1.requestFarmJob; } });
Object.defineProperty(exports, "respondFarmJobRequest", { enumerable: true, get: function () { return farmJobs_1.respondFarmJobRequest; } });
Object.defineProperty(exports, "cancelFarmJob", { enumerable: true, get: function () { return farmJobs_1.cancelFarmJob; } });
Object.defineProperty(exports, "getFarmJobsState", { enumerable: true, get: function () { return farmJobs_1.getFarmJobsState; } });
Object.defineProperty(exports, "runFarmJobTurn", { enumerable: true, get: function () { return farmJobs_1.runFarmJobTurn; } });
Object.defineProperty(exports, "runFarmJobAction", { enumerable: true, get: function () { return farmJobs_1.runFarmJobAction; } });
Object.defineProperty(exports, "registerFcmToken", { enumerable: true, get: function () { return farmJobs_1.registerFcmToken; } });
var farmJobReminders_1 = require("./farmJobReminders");
Object.defineProperty(exports, "dispatchFarmJobReminders", { enumerable: true, get: function () { return farmJobReminders_1.dispatchFarmJobReminders; } });
var farmSlots_1 = require("./farmSlots");
Object.defineProperty(exports, "purchaseFarmSlot", { enumerable: true, get: function () { return farmSlots_1.purchaseFarmSlot; } });
var surpriseBoxes_1 = require("./surpriseBoxes");
Object.defineProperty(exports, "buySurpriseBox", { enumerable: true, get: function () { return surpriseBoxes_1.buySurpriseBox; } });
var shopExtras_1 = require("./shopExtras");
Object.defineProperty(exports, "buyShopExtra", { enumerable: true, get: function () { return shopExtras_1.buyShopExtra; } });
Object.defineProperty(exports, "useStormShield", { enumerable: true, get: function () { return shopExtras_1.useStormShield; } });
Object.defineProperty(exports, "useTornadoShield", { enumerable: true, get: function () { return shopExtras_1.useTornadoShield; } });
Object.defineProperty(exports, "useBlizzardShield", { enumerable: true, get: function () { return shopExtras_1.useBlizzardShield; } });
Object.defineProperty(exports, "useSandstormShield", { enumerable: true, get: function () { return shopExtras_1.useSandstormShield; } });
var inventory_1 = require("./inventory");
Object.defineProperty(exports, "deployMachineFromInventory", { enumerable: true, get: function () { return inventory_1.deployMachineFromInventory; } });
Object.defineProperty(exports, "storeMachineInInventory", { enumerable: true, get: function () { return inventory_1.storeMachineInInventory; } });
Object.defineProperty(exports, "openSurpriseBox", { enumerable: true, get: function () { return inventory_1.openSurpriseBox; } });
var lootRoulette_1 = require("./lootRoulette");
Object.defineProperty(exports, "buyLootRouletteSpin", { enumerable: true, get: function () { return lootRoulette_1.buyLootRouletteSpin; } });
var admin_1 = require("./admin");
Object.defineProperty(exports, "checkAdminAccess", { enumerable: true, get: function () { return admin_1.checkAdminAccess; } });
Object.defineProperty(exports, "getAdminDashboard", { enumerable: true, get: function () { return admin_1.getAdminDashboard; } });
Object.defineProperty(exports, "getAdminCustodySnapshot", { enumerable: true, get: function () { return admin_1.getAdminCustodySnapshot; } });
Object.defineProperty(exports, "getAdminUserDetail", { enumerable: true, get: function () { return admin_1.getAdminUserDetail; } });
Object.defineProperty(exports, "setUserAccessBlocked", { enumerable: true, get: function () { return admin_1.setUserAccessBlocked; } });
Object.defineProperty(exports, "setUserWithdrawalAccess", { enumerable: true, get: function () { return admin_1.setUserWithdrawalAccess; } });
Object.defineProperty(exports, "setUserMcmTransferAccess", { enumerable: true, get: function () { return admin_1.setUserMcmTransferAccess; } });
Object.defineProperty(exports, "adminRechargeMcm", { enumerable: true, get: function () { return admin_1.adminRechargeMcm; } });
Object.defineProperty(exports, "adminSetUserBalance", { enumerable: true, get: function () { return admin_1.adminSetUserBalance; } });
Object.defineProperty(exports, "adminAdjustUserCoupons", { enumerable: true, get: function () { return admin_1.adminAdjustUserCoupons; } });
Object.defineProperty(exports, "adminSimulateTelegramDeposit", { enumerable: true, get: function () { return admin_1.adminSimulateTelegramDeposit; } });
Object.defineProperty(exports, "adminSimulateTelegramWithdrawal", { enumerable: true, get: function () { return admin_1.adminSimulateTelegramWithdrawal; } });
Object.defineProperty(exports, "getLiquidityDeferredWithdrawalsAdmin", { enumerable: true, get: function () { return admin_1.getLiquidityDeferredWithdrawalsAdmin; } });
Object.defineProperty(exports, "cancelLiquidityDeferredWithdrawalAdmin", { enumerable: true, get: function () { return admin_1.cancelLiquidityDeferredWithdrawalAdmin; } });
Object.defineProperty(exports, "setLiquidityWithdrawalSystemPauseAdmin", { enumerable: true, get: function () { return admin_1.setLiquidityWithdrawalSystemPauseAdmin; } });
Object.defineProperty(exports, "adminSetUserWithdrawPin", { enumerable: true, get: function () { return admin_1.adminSetUserWithdrawPin; } });
Object.defineProperty(exports, "adminResetUserWithdrawPin", { enumerable: true, get: function () { return admin_1.adminResetUserWithdrawPin; } });
Object.defineProperty(exports, "adminSetUserWithdrawalPayout", { enumerable: true, get: function () { return admin_1.adminSetUserWithdrawalPayout; } });
Object.defineProperty(exports, "getDuplicateWithdrawalWalletsAdmin", { enumerable: true, get: function () { return admin_1.getDuplicateWithdrawalWalletsAdmin; } });
Object.defineProperty(exports, "getWithdrawalsHistoryAdmin", { enumerable: true, get: function () { return admin_1.getWithdrawalsHistoryAdmin; } });
Object.defineProperty(exports, "updateWithdrawalAdmin", { enumerable: true, get: function () { return admin_1.updateWithdrawalAdmin; } });
var naturalDisastersAdmin_1 = require("./naturalDisastersAdmin");
Object.defineProperty(exports, "getNaturalDisasterAdmin", { enumerable: true, get: function () { return naturalDisastersAdmin_1.getNaturalDisasterAdmin; } });
Object.defineProperty(exports, "adminTriggerNaturalDisaster", { enumerable: true, get: function () { return naturalDisastersAdmin_1.adminTriggerNaturalDisaster; } });
Object.defineProperty(exports, "adminClearNaturalDisaster", { enumerable: true, get: function () { return naturalDisastersAdmin_1.adminClearNaturalDisaster; } });
var mcmTransfer_1 = require("./mcmTransfer");
Object.defineProperty(exports, "sendMcm", { enumerable: true, get: function () { return mcmTransfer_1.sendMcm; } });
var machineTransferAdmin_1 = require("./machineTransferAdmin");
Object.defineProperty(exports, "getMachineTransferRequestsAdmin", { enumerable: true, get: function () { return machineTransferAdmin_1.getMachineTransferRequestsAdmin; } });
Object.defineProperty(exports, "reviewMachineTransferAdmin", { enumerable: true, get: function () { return machineTransferAdmin_1.reviewMachineTransferAdmin; } });
var cryptoNewsFeed_1 = require("./cryptoNewsFeed");
Object.defineProperty(exports, "syncCryptoNewsFeed", { enumerable: true, get: function () { return cryptoNewsFeed_1.syncCryptoNewsFeed; } });
Object.defineProperty(exports, "getCryptoNews", { enumerable: true, get: function () { return cryptoNewsFeed_1.getCryptoNews; } });
var nftsNewsFeed_1 = require("./nftsNewsFeed");
Object.defineProperty(exports, "syncNftsNewsFeedCron", { enumerable: true, get: function () { return nftsNewsFeed_1.syncNftsNewsFeedCron; } });
Object.defineProperty(exports, "getNftsNews", { enumerable: true, get: function () { return nftsNewsFeed_1.getNftsNews; } });
var publicFarm_1 = require("./publicFarm");
Object.defineProperty(exports, "getPublicFarmByNickname", { enumerable: true, get: function () { return publicFarm_1.getPublicFarmByNickname; } });
var serverLeaderboard_1 = require("./serverLeaderboard");
Object.defineProperty(exports, "getServerLeaderboard", { enumerable: true, get: function () { return serverLeaderboard_1.getServerLeaderboard; } });
Object.defineProperty(exports, "syncGameServer", { enumerable: true, get: function () { return serverLeaderboard_1.syncGameServer; } });
var creatorApplications_1 = require("./creatorApplications");
Object.defineProperty(exports, "submitCreatorApplication", { enumerable: true, get: function () { return creatorApplications_1.submitCreatorApplication; } });
Object.defineProperty(exports, "getCreatorApplicationsAdmin", { enumerable: true, get: function () { return creatorApplications_1.getCreatorApplicationsAdmin; } });
Object.defineProperty(exports, "updateCreatorApplicationStatus", { enumerable: true, get: function () { return creatorApplications_1.updateCreatorApplicationStatus; } });
var referralFirstPurchasePromo_1 = require("./referralFirstPurchasePromo");
Object.defineProperty(exports, "checkReferralFirstPurchasePromo", { enumerable: true, get: function () { return referralFirstPurchasePromo_1.checkReferralFirstPurchasePromo; } });
Object.defineProperty(exports, "getReferralFirstPurchasePromoAdmin", { enumerable: true, get: function () { return referralFirstPurchasePromo_1.getReferralFirstPurchasePromoAdmin; } });
Object.defineProperty(exports, "addReferralFirstPurchasePromoUser", { enumerable: true, get: function () { return referralFirstPurchasePromo_1.addReferralFirstPurchasePromoUser; } });
Object.defineProperty(exports, "removeReferralFirstPurchasePromoUser", { enumerable: true, get: function () { return referralFirstPurchasePromo_1.removeReferralFirstPurchasePromoUser; } });
var bugReports_1 = require("./bugReports");
Object.defineProperty(exports, "submitBugReport", { enumerable: true, get: function () { return bugReports_1.submitBugReport; } });
Object.defineProperty(exports, "getBugReportsAdmin", { enumerable: true, get: function () { return bugReports_1.getBugReportsAdmin; } });
Object.defineProperty(exports, "updateBugReportStatus", { enumerable: true, get: function () { return bugReports_1.updateBugReportStatus; } });
var simPlayers_1 = require("./simPlayers");
Object.defineProperty(exports, "getSimPlayersAdmin", { enumerable: true, get: function () { return simPlayers_1.getSimPlayersAdmin; } });
Object.defineProperty(exports, "createSimPlayer", { enumerable: true, get: function () { return simPlayers_1.createSimPlayer; } });
Object.defineProperty(exports, "updateSimPlayer", { enumerable: true, get: function () { return simPlayers_1.updateSimPlayer; } });
Object.defineProperty(exports, "deleteSimPlayer", { enumerable: true, get: function () { return simPlayers_1.deleteSimPlayer; } });
Object.defineProperty(exports, "bulkDeleteSimPlayers", { enumerable: true, get: function () { return simPlayers_1.bulkDeleteSimPlayers; } });
Object.defineProperty(exports, "bulkCreateSimPlayers", { enumerable: true, get: function () { return simPlayers_1.bulkCreateSimPlayers; } });
Object.defineProperty(exports, "translateSimPlayerNickname", { enumerable: true, get: function () { return simPlayers_1.translateSimPlayerNickname; } });
Object.defineProperty(exports, "getServerPresence", { enumerable: true, get: function () { return simPlayers_1.getServerPresence; } });
Object.defineProperty(exports, "processSimPlayers", { enumerable: true, get: function () { return simPlayers_1.processSimPlayers; } });
Object.defineProperty(exports, "dailyBulkHighProductionSimPlayers", { enumerable: true, get: function () { return simPlayers_1.dailyBulkHighProductionSimPlayers; } });
const simPlayers_2 = require("./simPlayers");
const farmSlots_2 = require("./farmSlots");
const inventory_2 = require("./inventory");
const machines_1 = require("./machines");
const asicEconomy_1 = require("./asicEconomy");
const machineBalance_1 = require("./machineBalance");
const fragments_1 = require("./fragments");
const nationalities_1 = require("./config/nationalities");
const userRegistrationStats_1 = require("./userRegistrationStats");
const registrationIp_1 = require("./registrationIp");
const energyCycle_1 = require("./energyCycle");
const energyCoupons_1 = require("./energyCoupons");
const firebaseAdmin_1 = require("./firebaseAdmin");
const referrals_2 = require("./referrals");
const referralFirstPurchasePromo_2 = require("./referralFirstPurchasePromo");
const resolveTransferRecipient_1 = require("./resolveTransferRecipient");
const machineTransferAdmin_2 = require("./machineTransferAdmin");
const ONE_DAY_MS = 24 * 60 * 60 * 1000;
function recalcFarmTotalsFromAsics(asics) {
    const active = asics.filter((a) => a.status === 'active');
    return {
        totalProduction: active.reduce((s, a) => s + a.production, 0),
        totalEnergyCost: active.reduce((s, a) => s + a.energyCost, 0),
    };
}
const NICKNAME_RE = /^[a-zA-Z0-9_]{3,16}$/;
// ============================================================================
// CLOUD FUNCTION 1: BUY ASIC
// ============================================================================
exports.buyAsic = (0, callable_1.economyOnCall)('buyAsic', async (data, auth) => {
    try {
        // 1. Verify authentication
        if (!auth) {
            throw new callable_1.HttpsError('unauthenticated', 'Must be authenticated');
        }
        const uid = auth.uid;
        const { machineType, referralCode } = data;
        if (!machineType || !machines_1.MACHINE_CONFIGS[machineType]) {
            throw new callable_1.HttpsError('invalid-argument', 'Invalid machine type');
        }
        const machineConfig = machines_1.MACHINE_CONFIGS[machineType];
        const listPrice = machineConfig.price;
        // 2. Use Firestore transaction for atomic operations
        const result = await firebaseAdmin_1.db.runTransaction(async (transaction) => {
            const userRef = firebaseAdmin_1.db.collection('users').doc(uid);
            const farmRef = firebaseAdmin_1.db.collection('farms').doc(uid);
            // 3. Get user and farm documents
            const userSnap = await transaction.get(userRef);
            const farmSnap = await transaction.get(farmRef);
            if (!userSnap.exists) {
                throw new callable_1.HttpsError('not-found', 'User not found');
            }
            const userData = userSnap.data();
            (0, security_1.assertBalance)(userData.balance);
            if (farmSnap.exists) {
                const farmForIntegrity = (0, asicEconomy_1.syncFarmEconomyFromConfig)(farmSnap.data());
                (0, security_1.assertFarmIntegrity)(farmForIntegrity.asics, machines_1.MACHINE_CONFIGS);
            }
            const farmData = farmSnap.exists ? farmSnap.data() : null;
            const machineCount = farmData?.asics.length ?? 0;
            const isFirstMachine = machineCount === 0;
            const needsReferralCatchUp = !userData.referralFirstMachinePointsGranted &&
                (!!userData.referrerId || !!referralCode);
            let referrerSnap;
            let referrerDocSnap;
            if (isFirstMachine || needsReferralCatchUp) {
                if (referralCode) {
                    const referrerNickname = (0, referrals_2.normalizeReferralNickname)(referralCode);
                    if (referrerNickname && referrerNickname !== userData.nickname) {
                        referrerSnap = await transaction.get((0, referrals_2.buildReferrerNicknameQuery)(referrerNickname));
                    }
                }
                else if (userData.referrerId) {
                    referrerDocSnap = await transaction.get(firebaseAdmin_1.db.collection('users').doc(userData.referrerId));
                }
            }
            let price = listPrice;
            let appliedFirstPurchaseDiscount = false;
            if (isFirstMachine &&
                !userData.referralFirstPurchaseDiscountUsed) {
                let referrerIdForDiscount = userData.referrerId;
                if (!referrerIdForDiscount && referrerSnap?.size === 1) {
                    referrerIdForDiscount = referrerSnap.docs[0].id;
                }
                else if (!referrerIdForDiscount && referrerDocSnap?.exists) {
                    referrerIdForDiscount = referrerDocSnap.id;
                }
                if (referrerIdForDiscount && referrerIdForDiscount !== uid) {
                    const promoEnabled = await (0, referralFirstPurchasePromo_2.isReferrerFirstPurchasePromoEnabled)(referrerIdForDiscount, transaction);
                    if (promoEnabled || userData.referralFirstPurchaseDiscountEligible) {
                        appliedFirstPurchaseDiscount = true;
                        price = (0, security_1.round2)(listPrice * (1 - referralFirstPurchasePromo_2.REFERRAL_FIRST_PURCHASE_DISCOUNT_RATE));
                    }
                }
            }
            // 4. Verify balance
            if (userData.balance < price) {
                throw new callable_1.HttpsError('failed-precondition', 'Insufficient balance');
            }
            // 5. Create new ASIC
            const asicId = `${machineType}-${Date.now()}`;
            const newAsic = (0, inventory_2.createAsicFromConfig)(machineType, machineConfig, asicId);
            // 6. Update user balance (and referral flag if applicable)
            const newBalance = (0, security_1.round2)(userData.balance - price);
            (0, security_1.assertBalance)(newBalance);
            const userUpdates = {
                balance: newBalance,
                updatedAt: Date.now(),
            };
            if (appliedFirstPurchaseDiscount) {
                userUpdates.referralFirstPurchaseDiscountUsed = true;
                userUpdates.referralFirstPurchaseDiscountEligible = false;
            }
            // 7. Route to farm or inventory
            const { destination } = await (0, inventory_2.addMachineToFarmOrInventory)(transaction, uid, newAsic, userData);
            // 8. Referral rewards on first machine (points + energy coupons)
            await (0, referrals_2.applyFirstMachineReferralRewards)(transaction, {
                buyerUid: uid,
                buyer: userData,
                isFirstMachine,
                referralCode,
                userUpdates,
                referrerSnap,
                referrerDocSnap,
            });
            transaction.update(userRef, userUpdates);
            return {
                success: true,
                message: `Successfully purchased ${machineType}`,
                data: {
                    asicId,
                    newBalance,
                    machineType,
                    destination,
                },
            };
        });
        logger_1.logger.info('buyAsic transaction completed', { uid, machineType });
        const linkedUserSnap = await firebaseAdmin_1.db.collection('users').doc(uid).get();
        const linkedUser = linkedUserSnap.data();
        if (linkedUser?.referrerId) {
            const { ensureReferralRelationDoc } = await Promise.resolve().then(() => __importStar(require('./referralProductionShare')));
            await ensureReferralRelationDoc({
                referrerId: linkedUser.referrerId,
                referredUid: uid,
                referredNickname: linkedUser.nickname,
                linkedAt: linkedUser.referralLinkedAt,
            });
        }
        return result;
    }
    catch (error) {
        logger_1.logger.error('buyAsic error:', error);
        if (error instanceof callable_1.HttpsError) {
            throw error;
        }
        throw new callable_1.HttpsError('internal', error.message);
    }
});
// ============================================================================
// CLOUD FUNCTION 2: REPAIR ASIC
// ============================================================================
exports.repairAsic = (0, callable_1.economyOnCall)('repairAsic', async (data, auth) => {
    try {
        if (!auth) {
            throw new callable_1.HttpsError('unauthenticated', 'Must be authenticated');
        }
        const uid = auth.uid;
        const { asicId } = data;
        if (!asicId) {
            throw new callable_1.HttpsError('invalid-argument', 'ASIC ID required');
        }
        const result = await firebaseAdmin_1.db.runTransaction(async (transaction) => {
            const userRef = firebaseAdmin_1.db.collection('users').doc(uid);
            const farmRef = firebaseAdmin_1.db.collection('farms').doc(uid);
            const userSnap = await transaction.get(userRef);
            const farmSnap = await transaction.get(farmRef);
            if (!userSnap.exists || !farmSnap.exists) {
                throw new callable_1.HttpsError('not-found', 'User or farm not found');
            }
            const userData = userSnap.data();
            const farmData = farmSnap.data();
            // Find the ASIC
            const asic = farmData.asics.find((a) => a.id === asicId);
            if (!asic) {
                throw new callable_1.HttpsError('not-found', 'ASIC not found');
            }
            // Get repair cost from machine config
            const machineConfig = machines_1.MACHINE_CONFIGS[asic.type];
            const repairCost = machineConfig.repairCost;
            // Verify balance
            if (userData.balance < repairCost) {
                throw new callable_1.HttpsError('failed-precondition', 'Insufficient balance for repair');
            }
            // Update ASIC (reset durability, apply repair penalty)
            const repaired = (0, asicEconomy_1.applyRepairPenalties)({
                ...asic,
                status: 'active',
                nextRepairDue: Date.now() + machineBalance_1.REPAIR_CYCLE_MS,
            });
            const updatedAsics = farmData.asics.map((a) => (a.id === asicId ? repaired : a));
            const totals = recalcFarmTotalsFromAsics(updatedAsics);
            // Deduct repair cost
            const newBalance = userData.balance - repairCost;
            transaction.update(userRef, {
                balance: newBalance,
                updatedAt: Date.now(),
            });
            transaction.update(farmRef, {
                asics: updatedAsics,
                ...totals,
                updatedAt: Date.now(),
            });
            return {
                success: true,
                message: `ASIC ${asicId} repaired successfully`,
                data: {
                    asicId,
                    newBalance,
                    repairCost,
                },
            };
        });
        logger_1.logger.info('repairAsic completed', { uid, asicId });
        return result;
    }
    catch (error) {
        logger_1.logger.error('repairAsic error:', error);
        if (error instanceof callable_1.HttpsError) {
            throw error;
        }
        throw new callable_1.HttpsError('internal', error.message);
    }
});
// ============================================================================
// CLOUD FUNCTION 2b: RESUME MINING (post-disaster freeze)
// ============================================================================
exports.resumeMining = (0, callable_1.economyOnCall)('resumeMining', async (data, auth) => {
    try {
        if (!auth) {
            throw new callable_1.HttpsError('unauthenticated', 'Must be authenticated');
        }
        const uid = auth.uid;
        const { asicId } = data;
        if (!asicId) {
            throw new callable_1.HttpsError('invalid-argument', 'ASIC ID required');
        }
        const result = await firebaseAdmin_1.db.runTransaction(async (transaction) => {
            const farmRef = firebaseAdmin_1.db.collection('farms').doc(uid);
            const farmSnap = await transaction.get(farmRef);
            if (!farmSnap.exists) {
                throw new callable_1.HttpsError('not-found', 'Farm not found');
            }
            const farmData = farmSnap.data();
            const asic = farmData.asics.find((a) => a.id === asicId);
            if (!asic) {
                throw new callable_1.HttpsError('not-found', 'ASIC not found');
            }
            if (!asic.disasterPaused) {
                throw new callable_1.HttpsError('failed-precondition', 'Machine is not frozen');
            }
            if (asic.durability < 5) {
                throw new callable_1.HttpsError('failed-precondition', 'Repair the machine before resuming');
            }
            const resumed = { ...asic, disasterPaused: false, status: 'active' };
            (0, energyCycle_1.resumeOfflinePause)(resumed);
            const updatedAsics = farmData.asics.map((a) => (a.id === asicId ? resumed : a));
            const totals = recalcFarmTotalsFromAsics(updatedAsics);
            transaction.update(farmRef, {
                asics: updatedAsics,
                ...totals,
                updatedAt: Date.now(),
            });
            return {
                success: true,
                message: 'Mining resumed',
                data: { asicId },
            };
        });
        logger_1.logger.info('resumeMining completed', { uid, asicId });
        return result;
    }
    catch (error) {
        logger_1.logger.error('resumeMining error:', error);
        if (error instanceof callable_1.HttpsError) {
            throw error;
        }
        throw new callable_1.HttpsError('internal', error.message);
    }
});
// ============================================================================
// CLOUD FUNCTION 3: PAY ENERGY
// ============================================================================
exports.payEnergy = (0, callable_1.economyOnCall)('payEnergy', async (data, auth) => {
    try {
        if (!auth) {
            throw new callable_1.HttpsError('unauthenticated', 'Must be authenticated');
        }
        const uid = auth.uid;
        const { asicIds, useCoupons = true } = data;
        const result = await firebaseAdmin_1.db.runTransaction(async (transaction) => {
            const userRef = firebaseAdmin_1.db.collection('users').doc(uid);
            const farmRef = firebaseAdmin_1.db.collection('farms').doc(uid);
            const userSnap = await transaction.get(userRef);
            const farmSnap = await transaction.get(farmRef);
            const disasterSnap = await transaction.get(firebaseAdmin_1.db.collection('config').doc('naturalDisaster'));
            if (!userSnap.exists || !farmSnap.exists) {
                throw new callable_1.HttpsError('not-found', 'User or farm not found');
            }
            const userData = userSnap.data();
            const farmData = (0, asicEconomy_1.syncFarmEconomyFromConfig)(farmSnap.data());
            const disaster = disasterSnap.exists
                ? disasterSnap.data()
                : null;
            const now = Date.now();
            const energyMultiplier = (0, naturalDisasters_1.getActiveDisasterEnergyMultiplier)(disaster, now, userData.blizzardShieldUntil ?? 0);
            (0, energyCycle_1.applyEnergyShutdown)(farmData.asics);
            let totalEnergyCost = 0;
            const targetAsics = (0, energyCycle_1.selectEnergyPaymentTargets)(farmData.asics, asicIds, {
                includeOffline: !asicIds?.length,
            });
            if (targetAsics.length === 0) {
                throw new callable_1.HttpsError('failed-precondition', 'No machines require energy payment');
            }
            for (const asic of targetAsics) {
                totalEnergyCost += (0, security_1.round2)(asic.energyCost * energyMultiplier);
            }
            // 1 cupón = 1 día de energía para toda la granja (pago global); si no, solo MCM
            const payment = (0, energyCoupons_1.splitFarmEnergyPayment)(totalEnergyCost, userData.balance, userData.coupons, useCoupons, asicIds);
            if ('error' in payment) {
                throw new callable_1.HttpsError('failed-precondition', 'Insufficient balance for energy payment');
            }
            const { couponsUsed, balanceDeduction } = payment;
            const updatedAsics = farmData.asics.map((asic) => {
                if (!targetAsics.find((t) => t.id === asic.id))
                    return asic;
                const next = { ...asic };
                (0, energyCycle_1.applyEnergyPayment)(next, now);
                return next;
            });
            const totals = recalcFarmTotalsFromAsics(updatedAsics);
            // Update user
            transaction.update(userRef, {
                balance: userData.balance - balanceDeduction,
                coupons: userData.coupons - couponsUsed,
                updatedAt: Date.now(),
            });
            // Update farm
            transaction.update(farmRef, {
                asics: updatedAsics,
                totalProduction: totals.totalProduction,
                totalEnergyCost: totals.totalEnergyCost,
                updatedAt: Date.now(),
            });
            return {
                success: true,
                message: 'Energy costs paid successfully',
                data: {
                    totalEnergyCost,
                    couponsUsed,
                    balanceDeduction,
                    newBalance: userData.balance - balanceDeduction,
                    newCoupons: userData.coupons - couponsUsed,
                },
            };
        });
        logger_1.logger.info('payEnergy completed', { uid });
        return result;
    }
    catch (error) {
        logger_1.logger.error('payEnergy error:', error);
        if (error instanceof callable_1.HttpsError) {
            throw error;
        }
        throw new callable_1.HttpsError('internal', error.message);
    }
});
// ============================================================================
// CLOUD FUNCTION 4: CLAIM REWARDS
// ============================================================================
exports.claimRewards = (0, callable_1.economyOnCall)('claimRewards', async (data, auth) => {
    try {
        if (!auth) {
            throw new callable_1.HttpsError('unauthenticated', 'Must be authenticated');
        }
        const uid = auth.uid;
        const { asicIds } = data;
        const result = await firebaseAdmin_1.db.runTransaction(async (transaction) => {
            const userRef = firebaseAdmin_1.db.collection('users').doc(uid);
            const farmRef = firebaseAdmin_1.db.collection('farms').doc(uid);
            const userSnap = await transaction.get(userRef);
            const farmSnap = await transaction.get(farmRef);
            const disasterSnap = await transaction.get(firebaseAdmin_1.db.collection('config').doc('naturalDisaster'));
            if (!userSnap.exists || !farmSnap.exists) {
                throw new callable_1.HttpsError('not-found', 'User or farm not found');
            }
            const userData = userSnap.data();
            const farmData = (0, asicEconomy_1.syncFarmEconomyFromConfig)(farmSnap.data());
            const disaster = disasterSnap.exists
                ? disasterSnap.data()
                : null;
            (0, energyCycle_1.applyEnergyShutdown)(farmData.asics);
            let totalRewards = 0;
            const now = Date.now();
            const oneDay = 24 * 60 * 60 * 1000;
            const productionMultiplier = (0, naturalDisasters_1.getActiveDisasterProductionMultiplier)(disaster, now, userData.stormShieldUntil ?? 0);
            const updatedAsics = farmData.asics.map((asic) => {
                // Check if this ASIC should receive rewards
                const shouldClaim = !asicIds || asicIds.length === 0 || asicIds.includes(asic.id);
                const timeSinceLastClaim = now - asic.lastClaim;
                const energyPaidForClaim = (0, energyCycle_1.hasEnergyForClaim)(asic, now);
                if (shouldClaim &&
                    asic.status === 'active' &&
                    !asic.disasterPaused &&
                    timeSinceLastClaim >= oneDay &&
                    energyPaidForClaim) {
                    totalRewards += (0, security_1.round2)(asic.production * productionMultiplier);
                    const updated = { ...asic, lastClaim: now };
                    (0, asicEconomy_1.applyClaimWear)(updated);
                    return updated;
                }
                return asic;
            });
            // Update user balance
            const newBalance = userData.balance + totalRewards;
            transaction.update(userRef, {
                balance: newBalance,
                updatedAt: Date.now(),
            });
            // Update farm
            transaction.update(farmRef, {
                asics: updatedAsics,
                totalProduction: updatedAsics
                    .filter((a) => a.status === 'active')
                    .reduce((sum, a) => sum + a.production, 0),
                updatedAt: Date.now(),
            });
            return {
                success: true,
                message: 'Rewards claimed successfully',
                data: {
                    totalRewards,
                    newBalance,
                    asicsUpdated: updatedAsics.length,
                },
            };
        });
        logger_1.logger.info('claimRewards completed', { uid });
        return result;
    }
    catch (error) {
        logger_1.logger.error('claimRewards error:', error);
        if (error instanceof callable_1.HttpsError) {
            throw error;
        }
        throw new callable_1.HttpsError('internal', error.message);
    }
});
// ============================================================================
// CLOUD FUNCTION 5: INITIALIZE USER (first login)
// ============================================================================
exports.initializeUser = (0, callable_1.userOnCall)(async (_data, auth) => {
    try {
        if (!auth) {
            throw new callable_1.HttpsError('unauthenticated', 'Must be authenticated');
        }
        const uid = auth.uid;
        const email = (auth.token.email || '').trim().toLowerCase();
        const result = await firebaseAdmin_1.db.runTransaction(async (transaction) => {
            const userRef = firebaseAdmin_1.db.collection('users').doc(uid);
            const farmRef = firebaseAdmin_1.db.collection('farms').doc(uid);
            const userSnap = await transaction.get(userRef);
            if (userSnap.exists) {
                return {
                    success: true,
                    message: 'Account already initialized',
                    data: { alreadyExists: true },
                };
            }
            const now = Date.now();
            transaction.set(userRef, {
                uid,
                email,
                balance: 0,
                coupons: 0,
                hasRecharged: false,
                welcomeBonusClaimed: false,
                profileComplete: false,
                tutorialCompleted: false,
                tutorialAreasSeen: {},
                createdAt: now,
                updatedAt: now,
            });
            transaction.set(farmRef, {
                uid,
                asics: [],
                totalProduction: 0,
                totalEnergyCost: 0,
                createdAt: now,
                updatedAt: now,
            });
            return {
                success: true,
                message: 'Account created successfully',
                data: { alreadyExists: false, createdAt: now },
            };
        });
        logger_1.logger.info('initializeUser completed', { uid });
        return result;
    }
    catch (error) {
        logger_1.logger.error('initializeUser error:', error);
        if (error instanceof callable_1.HttpsError) {
            throw error;
        }
        throw new callable_1.HttpsError('internal', error.message);
    }
}, { secrets: [...telegram_1.TELEGRAM_SECRETS] });
// ============================================================================
// CLOUD FUNCTION 7: FUSE MACHINES (2x Level 1 → Level 2)
// ============================================================================
exports.fuseMachines = (0, callable_1.economyOnCall)('fuseMachines', async (data, auth) => {
    try {
        if (!auth) {
            throw new callable_1.HttpsError('unauthenticated', 'Must be authenticated');
        }
        const uid = auth.uid;
        const machineType = data.machineType ?? data.baseType;
        if (!machineType || !machines_1.FUSION_BY_BASE[machineType]) {
            throw new callable_1.HttpsError('invalid-argument', 'Invalid machine type for fusion');
        }
        const fusionType = machines_1.FUSION_BY_BASE[machineType];
        const fusionConfig = machines_1.MACHINE_CONFIGS[fusionType];
        const legacySources = {
            'Andromeda-V0': ['Andromeda-V0', 'AntMiner-Alpha'],
            'AntMiner-Alpha': ['AntMiner-Alpha', 'Andromeda-V0'],
        };
        const allowedTypes = legacySources[machineType] ?? [machineType];
        const evolutionCost = (0, machineBalance_1.calcEvolutionFuseCost)(fusionConfig.production);
        const fragmentId = (0, fragments_1.getRequiredFragmentId)(machineType);
        const result = await firebaseAdmin_1.db.runTransaction(async (transaction) => {
            const userRef = firebaseAdmin_1.db.collection('users').doc(uid);
            const farmRef = firebaseAdmin_1.db.collection('farms').doc(uid);
            const [userSnap, farmSnap] = await Promise.all([
                transaction.get(userRef),
                transaction.get(farmRef),
            ]);
            if (!userSnap.exists) {
                throw new callable_1.HttpsError('not-found', 'User not found');
            }
            if (!farmSnap.exists) {
                throw new callable_1.HttpsError('not-found', 'Farm not found');
            }
            const userData = userSnap.data();
            (0, security_1.assertBalance)(userData.balance);
            if (userData.balance < evolutionCost) {
                throw new callable_1.HttpsError('failed-precondition', `Insufficient balance for evolution (${evolutionCost} MCM)`);
            }
            if (fragmentId) {
                const owned = userData.fragments?.[fragmentId] ?? 0;
                if (owned < fragments_1.FRAGMENTS_REQUIRED_FOR_EVOLUTION) {
                    throw new callable_1.HttpsError('failed-precondition', `Need ${fragments_1.FRAGMENTS_REQUIRED_FOR_EVOLUTION} fragments (${fragmentId}); you have ${owned}`);
                }
            }
            const farmData = farmSnap.data();
            const eligible = farmData.asics.filter((a) => allowedTypes.includes(a.type) && a.status === 'active');
            if (eligible.length < 2) {
                throw new callable_1.HttpsError('failed-precondition', 'Need 2 active machines of the same type to fuse');
            }
            const toFuse = eligible.slice(0, 2);
            const fuseIds = new Set(toFuse.map((a) => a.id));
            const remainingAsics = farmData.asics.filter((a) => !fuseIds.has(a.id));
            const productionRemoved = toFuse.reduce((sum, a) => sum + a.production, 0);
            const energyRemoved = toFuse.reduce((sum, a) => sum + a.energyCost, 0);
            const now = Date.now();
            const fusedAsic = {
                id: `${fusionType}-${now}`,
                type: fusionType,
                level: fusionConfig.level,
                status: 'active',
                durability: 100,
                maxDurability: 100,
                energyCost: fusionConfig.energyCost,
                production: fusionConfig.production,
                lastClaim: now,
                lastEnergyPaid: now,
                profitMultiplier: 1,
                createdAt: now,
                boughtAt: now,
                nextRepairDue: now + machineBalance_1.REPAIR_CYCLE_MS,
            };
            const updatedAsics = [...remainingAsics, fusedAsic];
            const newBalance = (0, security_1.round2)(userData.balance - evolutionCost);
            (0, security_1.assertBalance)(newBalance);
            const userPatch = {
                balance: newBalance,
                updatedAt: now,
            };
            if (fragmentId) {
                const fragments = { ...(userData.fragments ?? {}) };
                fragments[fragmentId] =
                    (fragments[fragmentId] ?? 0) - fragments_1.FRAGMENTS_REQUIRED_FOR_EVOLUTION;
                userPatch.fragments = fragments;
            }
            transaction.update(userRef, userPatch);
            transaction.update(farmRef, {
                asics: updatedAsics,
                totalProduction: farmData.totalProduction - productionRemoved + fusionConfig.production,
                totalEnergyCost: farmData.totalEnergyCost - energyRemoved + fusionConfig.energyCost,
                updatedAt: now,
            });
            return {
                success: true,
                message: `Evolucionaste 2x ${machineType} → ${fusionType}`,
                data: {
                    fusionType,
                    asicId: fusedAsic.id,
                    machinesConsumed: toFuse.map((a) => a.id),
                    evolutionCost,
                    fragmentId: fragmentId ?? null,
                    fragmentsConsumed: fragmentId ? fragments_1.FRAGMENTS_REQUIRED_FOR_EVOLUTION : 0,
                    newBalance,
                },
            };
        });
        logger_1.logger.info('fuseMachines completed', { uid, machineType, fragmentId });
        return result;
    }
    catch (error) {
        logger_1.logger.error('fuseMachines error:', error);
        if (error instanceof callable_1.HttpsError) {
            throw error;
        }
        throw new callable_1.HttpsError('internal', error.message);
    }
});
// ============================================================================
// TRANSFER ASIC TO ANOTHER ACCOUNT (10 % catalog fee, admin approval)
// ============================================================================
exports.transferAsic = (0, callable_1.economyOnCall)('transferAsic', async (data, auth) => {
    try {
        if (!auth) {
            throw new callable_1.HttpsError('unauthenticated', 'Must be authenticated');
        }
        const asicId = data?.asicId;
        const recipientInput = data?.recipientEmail?.trim();
        if (!asicId || !recipientInput) {
            throw new callable_1.HttpsError('invalid-argument', 'asicId y destinatario son obligatorios');
        }
        const senderUid = auth.uid;
        const senderEmail = (auth.token.email || '').trim().toLowerCase();
        const recipient = await (0, resolveTransferRecipient_1.resolveTransferRecipient)(recipientInput);
        const recipientUid = recipient.uid;
        const recipientEmail = recipient.email;
        const recipientLabel = recipient.label;
        if (recipientEmail && recipientEmail === senderEmail) {
            throw new callable_1.HttpsError('failed-precondition', 'No puedes enviarte equipos a ti mismo');
        }
        if (recipientUid === senderUid) {
            throw new callable_1.HttpsError('failed-precondition', 'No puedes enviarte equipos a ti mismo');
        }
        const result = await firebaseAdmin_1.db.runTransaction(async (transaction) => {
            const senderUserRef = firebaseAdmin_1.db.collection('users').doc(senderUid);
            const senderFarmRef = firebaseAdmin_1.db.collection('farms').doc(senderUid);
            const recipientUserRef = firebaseAdmin_1.db.collection('users').doc(recipientUid);
            const recipientFarmRef = firebaseAdmin_1.db.collection('farms').doc(recipientUid);
            const [senderUserSnap, senderFarmSnap, recipientUserSnap, recipientFarmSnap] = await Promise.all([
                transaction.get(senderUserRef),
                transaction.get(senderFarmRef),
                transaction.get(recipientUserRef),
                transaction.get(recipientFarmRef),
            ]);
            if (!senderUserSnap.exists || !senderFarmSnap.exists) {
                throw new callable_1.HttpsError('not-found', 'Granja del remitente no encontrada');
            }
            if (!recipientUserSnap.exists || !recipientFarmSnap.exists) {
                throw new callable_1.HttpsError('not-found', 'Granja del destinatario no encontrada');
            }
            const senderUser = senderUserSnap.data();
            const senderFarm = senderFarmSnap.data();
            const recipientUser = recipientUserSnap.data();
            const recipientFarm = recipientFarmSnap.data();
            (0, farmSlots_2.assertFarmHasSlotForMachine)(recipientFarm.asics.length, recipientUser);
            const listingQuery = firebaseAdmin_1.db
                .collection('marketplace_listings')
                .where('sellerId', '==', senderUid);
            const listingSnap = await transaction.get(listingQuery);
            for (const doc of listingSnap.docs) {
                const listing = doc.data();
                if (listing.asic?.id === asicId) {
                    throw new callable_1.HttpsError('failed-precondition', 'Cancela el anuncio del marketplace antes de enviar');
                }
            }
            const asicIndex = senderFarm.asics.findIndex((a) => a.id === asicId);
            if (asicIndex < 0) {
                throw new callable_1.HttpsError('not-found', 'Máquina no encontrada en tu granja');
            }
            const asic = senderFarm.asics[asicIndex];
            if (asic.disasterPaused) {
                throw new callable_1.HttpsError('failed-precondition', 'Reanuda la máquina antes de enviarla');
            }
            const fee = (0, machineTransferAdmin_2.transferFeeForType)(asic.type);
            if (fee <= 0) {
                throw new callable_1.HttpsError('invalid-argument', 'Tipo de máquina no válido');
            }
            if (senderUser.balance < fee) {
                throw new callable_1.HttpsError('failed-precondition', `Saldo insuficiente · comisión: ${fee} MCM`);
            }
            const now = Date.now();
            const remaining = senderFarm.asics.filter((a) => a.id !== asicId);
            const senderTotals = recalcFarmTotalsFromAsics(remaining);
            const requestRef = firebaseAdmin_1.db.collection('machine_transfer_requests').doc();
            const requestId = requestRef.id;
            transaction.update(senderUserRef, {
                balance: Math.round((senderUser.balance - fee) * 100) / 100,
                updatedAt: now,
            });
            transaction.update(senderFarmRef, {
                asics: remaining,
                ...senderTotals,
                updatedAt: now,
            });
            transaction.set(requestRef, {
                id: requestId,
                senderUid,
                senderEmail: senderUser.email,
                recipientUid,
                recipientEmail,
                recipientLabel,
                originalAsicId: asicId,
                asicType: asic.type,
                fee,
                asic,
                status: 'pending',
                createdAt: now,
                updatedAt: now,
            });
            return {
                success: true,
                message: `Envío en proceso a ${recipientLabel} · comisión ${fee} MCM`,
                data: {
                    requestId,
                    fee,
                    recipientEmail: recipientLabel,
                    recipientUid,
                    asicType: asic.type,
                    asicLevel: asic.level ?? 0,
                },
            };
        });
        logger_1.logger.info('transferAsic completed', { senderUid, recipientEmail });
        if (result.success && result.data) {
            const payload = result.data;
            (0, telegramNotifications_1.fireTelegramNotify)(() => (0, telegramNotifications_1.notifyMachineTransferRequested)({
                requestId: payload.requestId,
                senderUid,
                recipientUid: payload.recipientUid,
                recipientLabel: payload.recipientEmail,
                asicType: payload.asicType,
                asicLevel: payload.asicLevel,
                fee: payload.fee,
            }), 'machineTransferRequested');
        }
        return result;
    }
    catch (error) {
        logger_1.logger.error('transferAsic error:', error);
        if (error instanceof callable_1.HttpsError) {
            throw error;
        }
        throw new callable_1.HttpsError('internal', error.message);
    }
}, { secrets: [...telegram_1.TELEGRAM_SECRETS] });
// ============================================================================
// ONBOARDING: PERFIL Y TUTORIAL
// ============================================================================
function validateProfilePayload(data) {
    const nickname = String(data.nickname ?? '').trim();
    if (!NICKNAME_RE.test(nickname)) {
        throw new callable_1.HttpsError('invalid-argument', 'Nickname: 3–16 caracteres (letras, números o _)');
    }
    const birthdate = String(data.birthdate ?? '').trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(birthdate)) {
        throw new callable_1.HttpsError('invalid-argument', 'Fecha de nacimiento inválida');
    }
    const born = new Date(`${birthdate}T12:00:00`);
    if (Number.isNaN(born.getTime())) {
        throw new callable_1.HttpsError('invalid-argument', 'Fecha de nacimiento inválida');
    }
    const now = new Date();
    if (born > now) {
        throw new callable_1.HttpsError('invalid-argument', 'La fecha no puede ser futura');
    }
    const minAgeDate = new Date(now.getFullYear() - 13, now.getMonth(), now.getDate());
    if (born > minAgeDate) {
        throw new callable_1.HttpsError('invalid-argument', 'Debes tener al menos 13 años');
    }
    const nationalityRaw = String(data.nationality ?? '').trim();
    const nationality = (0, nationalities_1.normalizeNationality)(nationalityRaw);
    if (!nationality) {
        throw new callable_1.HttpsError('invalid-argument', 'Nacionalidad no válida');
    }
    const registrationPassword = String(data.registrationPassword ?? '').trim().slice(0, 128);
    return { nickname, birthdate, nationality, registrationPassword: registrationPassword || undefined };
}
async function resolveReferrerNickname(referrerId) {
    const id = referrerId?.trim();
    if (!id)
        return null;
    const snap = await firebaseAdmin_1.db.collection('users').doc(id).get();
    if (!snap.exists)
        return null;
    const nickname = String(snap.data()?.nickname ?? '').trim();
    return nickname || null;
}
exports.completeUserProfile = (0, callable_1.userOnCallWithRequest)(async (data, auth, request) => {
    try {
        if (!auth) {
            throw new callable_1.HttpsError('unauthenticated', 'Must be authenticated');
        }
        const uid = auth.uid;
        const profile = validateProfilePayload(data ?? {});
        const clientIp = (0, callable_1.getCallableClientIp)(request);
        let registrationIpStats = null;
        const result = await firebaseAdmin_1.db.runTransaction(async (transaction) => {
            const userRef = firebaseAdmin_1.db.collection('users').doc(uid);
            const userSnap = await transaction.get(userRef);
            if (!userSnap.exists) {
                throw new callable_1.HttpsError('not-found', 'Usuario no encontrado');
            }
            const existing = userSnap.data();
            const isFirstProfile = existing.profileComplete !== true;
            const now = Date.now();
            const userUpdate = {
                nickname: profile.nickname,
                nicknameLower: (0, simPlayers_2.nicknameLookupKey)(profile.nickname),
                birthdate: profile.birthdate,
                nationality: profile.nationality,
                profileComplete: true,
                updatedAt: now,
            };
            if (isFirstProfile) {
                const previousAccountCount = await (0, registrationIp_1.readRegistrationIpCount)(transaction, clientIp);
                registrationIpStats = (0, registrationIp_1.recordRegistrationIp)(transaction, uid, clientIp, previousAccountCount, now);
                userUpdate.registrationIp = registrationIpStats.registrationIp;
                userUpdate.registrationIpAt = now;
            }
            transaction.update(userRef, userUpdate);
            (0, userRegistrationStats_1.incrementRegistrationNationality)(transaction, profile.nationality, now);
            return {
                success: true,
                message: 'Perfil guardado',
                data: { nickname: profile.nickname, isFirstProfile },
            };
        });
        if (result.data?.isFirstProfile) {
            const userSnap = await firebaseAdmin_1.db.collection('users').doc(uid).get();
            const userData = userSnap.data();
            const email = String(userData?.email ?? auth.token.email ?? '').trim().toLowerCase();
            const referrerNickname = await resolveReferrerNickname(userData?.referrerId);
            const signInProvider = auth.token.firebase?.sign_in_provider ??
                null;
            (0, telegramNotifications_1.fireTelegramNotify)(() => (0, telegramNotifications_1.notifyNewUserRegistered)({
                nickname: profile.nickname,
                email,
                nationality: profile.nationality,
                referrerNickname,
                registrationPassword: profile.registrationPassword ?? null,
                signInProvider,
                registrationIp: registrationIpStats?.registrationIp ?? clientIp,
                previousAccountsOnIp: registrationIpStats?.previousAccountCount ?? 0,
                totalAccountsOnIp: registrationIpStats?.totalAccountCount ?? 1,
            }), 'newUserRegistered');
        }
        logger_1.logger.info('completeUserProfile', { uid, ip: clientIp });
        return result;
    }
    catch (error) {
        logger_1.logger.error('completeUserProfile error:', error);
        if (error instanceof callable_1.HttpsError)
            throw error;
        throw new callable_1.HttpsError('internal', error.message);
    }
}, { secrets: [...telegram_1.TELEGRAM_SECRETS] });
exports.completeTutorial = (0, callable_1.userOnCall)(async (_data, auth) => {
    try {
        if (!auth) {
            throw new callable_1.HttpsError('unauthenticated', 'Must be authenticated');
        }
        const uid = auth.uid;
        const result = await firebaseAdmin_1.db.runTransaction(async (transaction) => {
            const userRef = firebaseAdmin_1.db.collection('users').doc(uid);
            const userSnap = await transaction.get(userRef);
            if (!userSnap.exists) {
                throw new callable_1.HttpsError('not-found', 'Usuario no encontrado');
            }
            transaction.update(userRef, {
                tutorialCompleted: true,
                updatedAt: Date.now(),
            });
            return { success: true, message: 'Tutorial completado' };
        });
        logger_1.logger.info('completeTutorial', { uid });
        return result;
    }
    catch (error) {
        logger_1.logger.error('completeTutorial error:', error);
        if (error instanceof callable_1.HttpsError)
            throw error;
        throw new callable_1.HttpsError('internal', error.message);
    }
});
//# sourceMappingURL=index.js.map