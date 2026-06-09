"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.completeTutorial = exports.completeUserProfile = exports.transferAsic = exports.fuseMachines = exports.initializeUser = exports.claimRewards = exports.payEnergy = exports.resumeMining = exports.repairAsic = exports.buyAsic = exports.processSimPlayers = exports.getServerPresence = exports.translateSimPlayerNickname = exports.bulkCreateSimPlayers = exports.deleteSimPlayer = exports.updateSimPlayer = exports.createSimPlayer = exports.getSimPlayersAdmin = exports.getPublicFarmByNickname = exports.adminRechargeMcm = exports.setUserAccessBlocked = exports.getAdminUserDetail = exports.getAdminDashboard = exports.checkAdminAccess = exports.buySurpriseBox = exports.purchaseFarmSlot = exports.syncMetaBot = exports.setMetaBotEnabled = exports.processMetaBot = exports.purchaseMetaBot = exports.claimReferralReward = exports.nowPaymentsPayoutWebhook = exports.syncWithdrawals = exports.setWithdrawalPayout = exports.requestWithdrawal = exports.processPendingWithdrawals = exports.getWithdrawalConfig = exports.syncCryptoDeposit = exports.nowPaymentsWebhook = exports.getCryptoPaymentConfig = exports.createCryptoDeposit = exports.buyMarketplaceListing = exports.cancelMarketplaceListing = exports.sellAsicToSystem = exports.listAsicForSale = void 0;
const logger_1 = require("firebase-functions/logger");
const callable_1 = require("./callable");
const security_1 = require("./security");
var marketplace_1 = require("./marketplace");
Object.defineProperty(exports, "listAsicForSale", { enumerable: true, get: function () { return marketplace_1.listAsicForSale; } });
Object.defineProperty(exports, "sellAsicToSystem", { enumerable: true, get: function () { return marketplace_1.sellAsicToSystem; } });
Object.defineProperty(exports, "cancelMarketplaceListing", { enumerable: true, get: function () { return marketplace_1.cancelMarketplaceListing; } });
Object.defineProperty(exports, "buyMarketplaceListing", { enumerable: true, get: function () { return marketplace_1.buyMarketplaceListing; } });
var cryptoDeposits_1 = require("./cryptoDeposits");
Object.defineProperty(exports, "createCryptoDeposit", { enumerable: true, get: function () { return cryptoDeposits_1.createCryptoDeposit; } });
Object.defineProperty(exports, "getCryptoPaymentConfig", { enumerable: true, get: function () { return cryptoDeposits_1.getCryptoPaymentConfig; } });
Object.defineProperty(exports, "nowPaymentsWebhook", { enumerable: true, get: function () { return cryptoDeposits_1.nowPaymentsWebhook; } });
Object.defineProperty(exports, "syncCryptoDeposit", { enumerable: true, get: function () { return cryptoDeposits_1.syncCryptoDeposit; } });
var withdrawals_1 = require("./withdrawals");
Object.defineProperty(exports, "getWithdrawalConfig", { enumerable: true, get: function () { return withdrawals_1.getWithdrawalConfig; } });
Object.defineProperty(exports, "processPendingWithdrawals", { enumerable: true, get: function () { return withdrawals_1.processPendingWithdrawals; } });
Object.defineProperty(exports, "requestWithdrawal", { enumerable: true, get: function () { return withdrawals_1.requestWithdrawal; } });
Object.defineProperty(exports, "setWithdrawalPayout", { enumerable: true, get: function () { return withdrawals_1.setWithdrawalPayout; } });
Object.defineProperty(exports, "syncWithdrawals", { enumerable: true, get: function () { return withdrawals_1.syncWithdrawals; } });
var withdrawalPayouts_1 = require("./withdrawalPayouts");
Object.defineProperty(exports, "nowPaymentsPayoutWebhook", { enumerable: true, get: function () { return withdrawalPayouts_1.nowPaymentsPayoutWebhook; } });
var referrals_1 = require("./referrals");
Object.defineProperty(exports, "claimReferralReward", { enumerable: true, get: function () { return referrals_1.claimReferralReward; } });
var metaBot_1 = require("./metaBot");
Object.defineProperty(exports, "purchaseMetaBot", { enumerable: true, get: function () { return metaBot_1.purchaseMetaBot; } });
Object.defineProperty(exports, "processMetaBot", { enumerable: true, get: function () { return metaBot_1.processMetaBot; } });
Object.defineProperty(exports, "setMetaBotEnabled", { enumerable: true, get: function () { return metaBot_1.setMetaBotEnabled; } });
Object.defineProperty(exports, "syncMetaBot", { enumerable: true, get: function () { return metaBot_1.syncMetaBot; } });
var farmSlots_1 = require("./farmSlots");
Object.defineProperty(exports, "purchaseFarmSlot", { enumerable: true, get: function () { return farmSlots_1.purchaseFarmSlot; } });
var surpriseBoxes_1 = require("./surpriseBoxes");
Object.defineProperty(exports, "buySurpriseBox", { enumerable: true, get: function () { return surpriseBoxes_1.buySurpriseBox; } });
var admin_1 = require("./admin");
Object.defineProperty(exports, "checkAdminAccess", { enumerable: true, get: function () { return admin_1.checkAdminAccess; } });
Object.defineProperty(exports, "getAdminDashboard", { enumerable: true, get: function () { return admin_1.getAdminDashboard; } });
Object.defineProperty(exports, "getAdminUserDetail", { enumerable: true, get: function () { return admin_1.getAdminUserDetail; } });
Object.defineProperty(exports, "setUserAccessBlocked", { enumerable: true, get: function () { return admin_1.setUserAccessBlocked; } });
Object.defineProperty(exports, "adminRechargeMcm", { enumerable: true, get: function () { return admin_1.adminRechargeMcm; } });
var publicFarm_1 = require("./publicFarm");
Object.defineProperty(exports, "getPublicFarmByNickname", { enumerable: true, get: function () { return publicFarm_1.getPublicFarmByNickname; } });
var simPlayers_1 = require("./simPlayers");
Object.defineProperty(exports, "getSimPlayersAdmin", { enumerable: true, get: function () { return simPlayers_1.getSimPlayersAdmin; } });
Object.defineProperty(exports, "createSimPlayer", { enumerable: true, get: function () { return simPlayers_1.createSimPlayer; } });
Object.defineProperty(exports, "updateSimPlayer", { enumerable: true, get: function () { return simPlayers_1.updateSimPlayer; } });
Object.defineProperty(exports, "deleteSimPlayer", { enumerable: true, get: function () { return simPlayers_1.deleteSimPlayer; } });
Object.defineProperty(exports, "bulkCreateSimPlayers", { enumerable: true, get: function () { return simPlayers_1.bulkCreateSimPlayers; } });
Object.defineProperty(exports, "translateSimPlayerNickname", { enumerable: true, get: function () { return simPlayers_1.translateSimPlayerNickname; } });
Object.defineProperty(exports, "getServerPresence", { enumerable: true, get: function () { return simPlayers_1.getServerPresence; } });
Object.defineProperty(exports, "processSimPlayers", { enumerable: true, get: function () { return simPlayers_1.processSimPlayers; } });
const farmSlots_2 = require("./farmSlots");
const machines_1 = require("./machines");
const asicEconomy_1 = require("./asicEconomy");
const machineBalance_1 = require("./machineBalance");
const nationalities_1 = require("./config/nationalities");
const energyCycle_1 = require("./energyCycle");
const firebaseAdmin_1 = require("./firebaseAdmin");
const referrals_2 = require("./referrals");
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
        const price = machineConfig.price;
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
            // 4. Verify balance
            if (userData.balance < price) {
                throw new callable_1.HttpsError('failed-precondition', 'Insufficient balance');
            }
            const farmData = farmSnap.exists ? farmSnap.data() : null;
            const machineCount = farmData?.asics.length ?? 0;
            (0, farmSlots_2.assertFarmHasSlotForMachine)(machineCount, userData);
            const isFirstMachine = machineCount === 0;
            let referrerSnap;
            if (isFirstMachine && referralCode) {
                const referrerNickname = (0, referrals_2.normalizeReferralNickname)(referralCode);
                if (referrerNickname && referrerNickname !== userData.nickname) {
                    referrerSnap = await transaction.get((0, referrals_2.buildReferrerNicknameQuery)(referrerNickname));
                }
            }
            // 5. Create new ASIC
            const asicId = `${machineType}-${Date.now()}`;
            const newAsic = {
                id: asicId,
                type: machineType,
                level: 1,
                status: 'active',
                durability: 100,
                maxDurability: 100,
                energyCost: machineConfig.energyCost,
                production: machineConfig.production,
                lastClaim: Date.now(),
                lastEnergyPaid: Date.now(),
                profitMultiplier: 1,
                createdAt: Date.now(),
                boughtAt: Date.now(),
                nextRepairDue: Date.now() + machineBalance_1.REPAIR_CYCLE_MS,
            };
            // 6. Update user balance (and referral flag if applicable)
            const newBalance = (0, security_1.round2)(userData.balance - price);
            (0, security_1.assertBalance)(newBalance);
            const userUpdates = {
                balance: newBalance,
                updatedAt: Date.now(),
            };
            // 7. Update farm with new ASIC
            if (farmSnap.exists) {
                const farmData = farmSnap.data();
                const updatedAsics = [...farmData.asics, newAsic];
                transaction.update(farmRef, {
                    asics: updatedAsics,
                    totalProduction: farmData.totalProduction + machineConfig.production,
                    totalEnergyCost: farmData.totalEnergyCost + machineConfig.energyCost,
                    updatedAt: Date.now(),
                });
            }
            else {
                // Create farm if doesn't exist
                transaction.set(farmRef, {
                    uid,
                    asics: [newAsic],
                    totalProduction: machineConfig.production,
                    totalEnergyCost: machineConfig.energyCost,
                    createdAt: Date.now(),
                    updatedAt: Date.now(),
                });
            }
            // 8. Referral rewards on first machine (points + energy coupons)
            await (0, referrals_2.applyFirstMachineReferralRewards)(transaction, {
                buyerUid: uid,
                buyer: userData,
                isFirstMachine,
                referralCode,
                userUpdates,
                referrerSnap,
            });
            transaction.update(userRef, userUpdates);
            return {
                success: true,
                message: `Successfully purchased ${machineType}`,
                data: {
                    asicId,
                    newBalance,
                    machineType,
                },
            };
        });
        logger_1.logger.info('buyAsic transaction completed', { uid, machineType });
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
            if (!userSnap.exists || !farmSnap.exists) {
                throw new callable_1.HttpsError('not-found', 'User or farm not found');
            }
            const userData = userSnap.data();
            const farmData = (0, asicEconomy_1.syncFarmEconomyFromConfig)(farmSnap.data());
            (0, energyCycle_1.applyEnergyShutdown)(farmData.asics);
            // Calculate total energy cost
            let totalEnergyCost = 0;
            const now = Date.now();
            const targetAsics = (0, energyCycle_1.selectEnergyPaymentTargets)(farmData.asics, asicIds);
            if (targetAsics.length === 0) {
                throw new callable_1.HttpsError('failed-precondition', 'No machines require energy payment');
            }
            for (const asic of targetAsics) {
                totalEnergyCost += asic.energyCost;
            }
            // Deduct from coupons first, then balance
            let couponsUsed = 0;
            let balanceDeduction = totalEnergyCost;
            if (useCoupons && userData.coupons > 0) {
                couponsUsed = Math.min(userData.coupons, totalEnergyCost);
                balanceDeduction = totalEnergyCost - couponsUsed;
            }
            // Verify balance
            if (userData.balance < balanceDeduction) {
                throw new callable_1.HttpsError('failed-precondition', 'Insufficient balance for energy payment');
            }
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
            if (!userSnap.exists || !farmSnap.exists) {
                throw new callable_1.HttpsError('not-found', 'User or farm not found');
            }
            const userData = userSnap.data();
            const farmData = (0, asicEconomy_1.syncFarmEconomyFromConfig)(farmSnap.data());
            (0, energyCycle_1.applyEnergyShutdown)(farmData.asics);
            // Calculate rewards and apply wear
            let totalRewards = 0;
            const now = Date.now();
            const oneDay = 24 * 60 * 60 * 1000;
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
                    totalRewards += asic.production;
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
                data: { alreadyExists: false },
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
});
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
            transaction.update(userRef, {
                balance: newBalance,
                updatedAt: now,
            });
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
                    newBalance,
                },
            };
        });
        logger_1.logger.info('fuseMachines completed', { uid, machineType });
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
// TRANSFER ASIC TO ANOTHER ACCOUNT (10 % catalog fee)
// ============================================================================
const TRANSFER_FEE_RATE = 0.1;
function transferFeeForType(type) {
    const cfg = machines_1.MACHINE_CONFIGS[type];
    if (!cfg)
        return 0;
    return Math.round(cfg.price * TRANSFER_FEE_RATE * 100) / 100;
}
exports.transferAsic = (0, callable_1.economyOnCall)('transferAsic', async (data, auth) => {
    try {
        if (!auth) {
            throw new callable_1.HttpsError('unauthenticated', 'Must be authenticated');
        }
        const asicId = data?.asicId;
        const recipientEmail = data?.recipientEmail?.trim()?.toLowerCase();
        if (!asicId || !recipientEmail || !recipientEmail.includes('@')) {
            throw new callable_1.HttpsError('invalid-argument', 'asicId y recipientEmail son obligatorios');
        }
        const senderUid = auth.uid;
        const senderEmail = (auth.token.email || '').trim().toLowerCase();
        if (recipientEmail === senderEmail) {
            throw new callable_1.HttpsError('failed-precondition', 'No puedes enviarte equipos a ti mismo');
        }
        const recipientQuery = await firebaseAdmin_1.db
            .collection('users')
            .where('email', '==', recipientEmail)
            .limit(1)
            .get();
        if (recipientQuery.empty) {
            throw new callable_1.HttpsError('not-found', 'No hay ninguna cuenta con ese correo');
        }
        const recipientUid = recipientQuery.docs[0].id;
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
            const fee = transferFeeForType(asic.type);
            if (fee <= 0) {
                throw new callable_1.HttpsError('invalid-argument', 'Tipo de máquina no válido');
            }
            if (senderUser.balance < fee) {
                throw new callable_1.HttpsError('failed-precondition', `Saldo insuficiente · comisión: ${fee} MCM`);
            }
            const now = Date.now();
            const transferred = {
                ...asic,
                id: `${asic.type}-xfer-${now}`,
                boughtAt: now,
                lastClaim: now,
                lastEnergyPaid: now,
            };
            const remaining = senderFarm.asics.filter((a) => a.id !== asicId);
            const recipientAsics = [...recipientFarm.asics, transferred];
            const senderTotals = recalcFarmTotalsFromAsics(remaining);
            const recipientTotals = recalcFarmTotalsFromAsics(recipientAsics);
            transaction.update(senderUserRef, {
                balance: Math.round((senderUser.balance - fee) * 100) / 100,
                updatedAt: now,
            });
            transaction.update(senderFarmRef, {
                asics: remaining,
                ...senderTotals,
                updatedAt: now,
            });
            transaction.update(recipientFarmRef, {
                asics: recipientAsics,
                ...recipientTotals,
                updatedAt: now,
            });
            return {
                success: true,
                message: `Equipo enviado a ${recipientEmail} · comisión ${fee} MCM`,
                data: {
                    fee,
                    recipientEmail,
                    recipientUid,
                    asicId: transferred.id,
                    asicType: asic.type,
                },
            };
        });
        logger_1.logger.info('transferAsic completed', { senderUid, recipientEmail });
        return result;
    }
    catch (error) {
        logger_1.logger.error('transferAsic error:', error);
        if (error instanceof callable_1.HttpsError) {
            throw error;
        }
        throw new callable_1.HttpsError('internal', error.message);
    }
});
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
    return { nickname, birthdate, nationality };
}
exports.completeUserProfile = (0, callable_1.userOnCall)(async (data, auth) => {
    try {
        if (!auth) {
            throw new callable_1.HttpsError('unauthenticated', 'Must be authenticated');
        }
        const uid = auth.uid;
        const profile = validateProfilePayload(data ?? {});
        const result = await firebaseAdmin_1.db.runTransaction(async (transaction) => {
            const userRef = firebaseAdmin_1.db.collection('users').doc(uid);
            const userSnap = await transaction.get(userRef);
            if (!userSnap.exists) {
                throw new callable_1.HttpsError('not-found', 'Usuario no encontrado');
            }
            const now = Date.now();
            transaction.update(userRef, {
                nickname: profile.nickname,
                nicknameLower: profile.nickname.toLowerCase(),
                birthdate: profile.birthdate,
                nationality: profile.nationality,
                profileComplete: true,
                updatedAt: now,
            });
            return {
                success: true,
                message: 'Perfil guardado',
                data: { nickname: profile.nickname },
            };
        });
        logger_1.logger.info('completeUserProfile', { uid });
        return result;
    }
    catch (error) {
        logger_1.logger.error('completeUserProfile error:', error);
        if (error instanceof callable_1.HttpsError)
            throw error;
        throw new callable_1.HttpsError('internal', error.message);
    }
});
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