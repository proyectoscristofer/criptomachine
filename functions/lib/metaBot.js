"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.processMetaBot = exports.setMetaBotEnabled = exports.syncMetaBot = exports.purchaseMetaBot = void 0;
exports.runMetaBotForUser = runMetaBotForUser;
const logger_1 = require("firebase-functions/logger");
const scheduler_1 = require("firebase-functions/v2/scheduler");
const callable_1 = require("./callable");
const security_1 = require("./security");
const machines_1 = require("./machines");
const asicEconomy_1 = require("./asicEconomy");
const machineBalance_1 = require("./machineBalance");
const energyCycle_1 = require("./energyCycle");
const metaBot_1 = require("./config/metaBot");
const firebaseAdmin_1 = require("./firebaseAdmin");
function isMetaBotEnabled(enabled) {
    return enabled !== false;
}
function recalcFarmTotalsFromAsics(asics) {
    const active = asics.filter((a) => a.status === 'active');
    return {
        totalProduction: (0, security_1.round2)(active.reduce((s, a) => s + a.production, 0)),
        totalEnergyCost: (0, security_1.round2)(active.reduce((s, a) => s + a.energyCost, 0)),
    };
}
/** Máquinas que reclamará el bot tras reanudar + pagar energía */
function estimateClaimableRewards(asics, now) {
    return (0, security_1.round2)(asics.reduce((sum, asic) => {
        const timeSinceLastClaim = now - asic.lastClaim;
        const canClaimAfterPrep = (asic.status === 'active' || asic.status === 'offline') &&
            !asic.disasterPaused &&
            timeSinceLastClaim >= metaBot_1.ONE_DAY_MS;
        if (canClaimAfterPrep) {
            return sum + asic.production;
        }
        return sum;
    }, 0));
}
function claimBotRewards(asics, now) {
    let rewardsClaimed = 0;
    const updated = asics.map((asic) => {
        const timeSinceLastClaim = now - asic.lastClaim;
        const energyPaidForClaim = (0, energyCycle_1.hasEnergyForClaim)(asic, now);
        if (asic.status === 'active' &&
            !asic.disasterPaused &&
            timeSinceLastClaim >= metaBot_1.ONE_DAY_MS &&
            energyPaidForClaim) {
            rewardsClaimed = (0, security_1.round2)(rewardsClaimed + asic.production);
            const next = { ...asic, lastClaim: now };
            (0, asicEconomy_1.applyClaimWear)(next);
            return next;
        }
        return asic;
    });
    return { asics: updated, rewardsClaimed };
}
function runBotActions(userData, farmData, now) {
    const farm = (0, asicEconomy_1.syncFarmEconomyFromConfig)(farmData);
    (0, energyCycle_1.applyEnergyShutdown)(farm.asics, now);
    const totals = recalcFarmTotalsFromAsics(farm.asics);
    farm.totalProduction = totals.totalProduction;
    farm.totalEnergyCost = totals.totalEnergyCost;
    const serviceFee = (0, metaBot_1.calcMetaBotDailyFee)(farm.totalProduction);
    const claimablePreview = estimateClaimableRewards(farm.asics, now);
    if (serviceFee > 0 && (0, security_1.round2)(userData.balance + claimablePreview) < serviceFee) {
        return {
            user: userData,
            farm,
            summary: {
                skipped: true,
                skipReason: 'insufficient_balance_for_fee',
                serviceFee,
            },
        };
    }
    let balance = (0, security_1.round2)(userData.balance);
    let coupons = userData.coupons;
    const summary = {
        skipped: false,
        serviceFee,
        rewardsClaimed: 0,
        resumed: 0,
        repaired: 0,
        energyPaid: 0,
        energyCost: 0,
    };
    // 1. Resume disaster-paused machines
    farm.asics = farm.asics.map((asic) => {
        if (!asic.disasterPaused || asic.durability < 5)
            return asic;
        const resumed = { ...asic, disasterPaused: false, status: 'active' };
        (0, energyCycle_1.resumeOfflinePause)(resumed, now);
        summary.resumed = (summary.resumed ?? 0) + 1;
        return resumed;
    });
    // 2. Repair maintenance machines (while balance allows)
    const maintenance = farm.asics.filter((a) => a.status === 'maintenance');
    for (const asic of maintenance) {
        const machineConfig = machines_1.MACHINE_CONFIGS[asic.type];
        if (!machineConfig)
            continue;
        const repairCost = machineConfig.repairCost;
        if (balance < repairCost)
            break;
        balance = (0, security_1.round2)(balance - repairCost);
        const idx = farm.asics.findIndex((a) => a.id === asic.id);
        if (idx < 0)
            continue;
        const repaired = (0, asicEconomy_1.applyRepairPenalties)({
            ...farm.asics[idx],
            status: 'active',
            nextRepairDue: now + machineBalance_1.REPAIR_CYCLE_MS,
        });
        farm.asics[idx] = repaired;
        summary.repaired = (summary.repaired ?? 0) + 1;
    }
    // 3. Pay energy (coupons first, then balance) — before claim so offline machines reactivate
    const energyTargets = (0, energyCycle_1.selectEnergyPaymentTargets)(farm.asics, undefined, {
        includeOffline: true,
    });
    let totalEnergyCost = energyTargets.reduce((s, a) => s + a.energyCost, 0);
    totalEnergyCost = (0, security_1.round2)(totalEnergyCost);
    if (totalEnergyCost > 0) {
        let couponsUsed = 0;
        let balanceDeduction = totalEnergyCost;
        if (coupons > 0) {
            couponsUsed = Math.min(coupons, totalEnergyCost);
            balanceDeduction = (0, security_1.round2)(totalEnergyCost - couponsUsed);
        }
        if (balance >= balanceDeduction) {
            balance = (0, security_1.round2)(balance - balanceDeduction);
            coupons = (0, security_1.round2)(coupons - couponsUsed);
            for (const target of energyTargets) {
                const idx = farm.asics.findIndex((a) => a.id === target.id);
                if (idx < 0)
                    continue;
                const next = { ...farm.asics[idx] };
                (0, energyCycle_1.applyEnergyPayment)(next, now);
                farm.asics[idx] = next;
            }
            summary.energyPaid = energyTargets.length;
            summary.energyCost = totalEnergyCost;
        }
    }
    // 4. Claim rewards (after energy — machines must be active with coverage)
    const claimResult = claimBotRewards(farm.asics, now);
    farm.asics = claimResult.asics;
    summary.rewardsClaimed = claimResult.rewardsClaimed;
    balance = (0, security_1.round2)(balance + summary.rewardsClaimed);
    balance = (0, security_1.round2)(balance - serviceFee);
    const finalTotals = recalcFarmTotalsFromAsics(farm.asics);
    farm.totalProduction = finalTotals.totalProduction;
    farm.totalEnergyCost = finalTotals.totalEnergyCost;
    farm.updatedAt = now;
    (0, security_1.assertBalance)(balance);
    return {
        user: {
            ...userData,
            balance,
            coupons,
            metaBotLastRunAt: now,
            updatedAt: now,
        },
        farm,
        summary,
    };
}
async function runMetaBotForUser(uid) {
    const now = Date.now();
    return firebaseAdmin_1.db.runTransaction(async (transaction) => {
        const userRef = firebaseAdmin_1.db.collection('users').doc(uid);
        const farmRef = firebaseAdmin_1.db.collection('farms').doc(uid);
        const [userSnap, farmSnap] = await Promise.all([
            transaction.get(userRef),
            transaction.get(farmRef),
        ]);
        if (!userSnap.exists || !farmSnap.exists) {
            return { skipped: true, skipReason: 'missing_documents' };
        }
        const userData = userSnap.data();
        const expiresAt = userData.metaBotExpiresAt ?? 0;
        if (expiresAt <= now) {
            return { skipped: true, skipReason: 'not_active' };
        }
        if (!isMetaBotEnabled(userData.metaBotEnabled)) {
            return { skipped: true, skipReason: 'disabled' };
        }
        const lastRun = userData.metaBotLastRunAt ?? 0;
        if (now - lastRun < metaBot_1.ONE_DAY_MS) {
            return { skipped: true, skipReason: 'already_ran_today' };
        }
        const farmData = (0, asicEconomy_1.syncFarmEconomyFromConfig)(farmSnap.data());
        (0, security_1.assertFarmIntegrity)(farmData.asics, machines_1.MACHINE_CONFIGS);
        const { user, farm, summary } = runBotActions(userData, farmData, now);
        if (!summary.skipped) {
            transaction.update(userRef, {
                balance: user.balance,
                coupons: user.coupons,
                metaBotLastRunAt: user.metaBotLastRunAt,
                updatedAt: user.updatedAt,
            });
            transaction.update(farmRef, {
                asics: farm.asics,
                totalProduction: farm.totalProduction,
                totalEnergyCost: farm.totalEnergyCost,
                updatedAt: farm.updatedAt,
            });
        }
        return summary;
    });
}
exports.purchaseMetaBot = (0, callable_1.economyOnCall)('purchaseMetaBot', async (_data, auth) => {
    try {
        if (!auth) {
            throw new callable_1.HttpsError('unauthenticated', 'Must be authenticated');
        }
        const uid = auth.uid;
        const result = await firebaseAdmin_1.db.runTransaction(async (transaction) => {
            const userRef = firebaseAdmin_1.db.collection('users').doc(uid);
            const userSnap = await transaction.get(userRef);
            if (!userSnap.exists) {
                throw new callable_1.HttpsError('not-found', 'User not found');
            }
            const userData = userSnap.data();
            const now = Date.now();
            const currentExpiry = userData.metaBotExpiresAt ?? 0;
            if (currentExpiry >= metaBot_1.META_BOT_PERMANENT_EXPIRY) {
                return {
                    success: true,
                    message: 'Meta Bot already active',
                    data: {
                        metaBotExpiresAt: currentExpiry,
                        newBalance: userData.balance,
                    },
                };
            }
            transaction.update(userRef, {
                metaBotExpiresAt: metaBot_1.META_BOT_PERMANENT_EXPIRY,
                metaBotEnabled: true,
                updatedAt: now,
            });
            return {
                success: true,
                message: 'Meta Bot activated',
                data: {
                    metaBotExpiresAt: metaBot_1.META_BOT_PERMANENT_EXPIRY,
                    metaBotEnabled: true,
                    newBalance: userData.balance,
                },
            };
        });
        logger_1.logger.info('purchaseMetaBot completed', { uid });
        if (result.success && result.message === 'Meta Bot activated') {
            try {
                const runSummary = await runMetaBotForUser(uid);
                if (!runSummary.skipped) {
                    result.data = {
                        ...result.data,
                        metaBotRun: runSummary,
                    };
                }
            }
            catch (runErr) {
                logger_1.logger.warn('purchaseMetaBot initial run failed', { uid, runErr });
            }
        }
        return result;
    }
    catch (error) {
        logger_1.logger.error('purchaseMetaBot error:', error);
        if (error instanceof callable_1.HttpsError)
            throw error;
        throw new callable_1.HttpsError('internal', error instanceof Error ? error.message : 'Unknown error');
    }
});
/** Client-triggered sync when 24 h elapsed — complements hourly scheduler */
exports.syncMetaBot = (0, callable_1.economyOnCall)('syncMetaBot', async (_data, auth) => {
    try {
        if (!auth) {
            throw new callable_1.HttpsError('unauthenticated', 'Must be authenticated');
        }
        const summary = await runMetaBotForUser(auth.uid);
        if (summary.skipped && summary.skipReason === 'not_active') {
            throw new callable_1.HttpsError('failed-precondition', 'Meta Bot is not active');
        }
        if (summary.skipped && summary.skipReason === 'disabled') {
            throw new callable_1.HttpsError('failed-precondition', 'Meta Bot is disabled');
        }
        return {
            success: true,
            message: summary.skipped ? 'Meta Bot already ran today' : 'Meta Bot completed daily run',
            data: { summary },
        };
    }
    catch (error) {
        logger_1.logger.error('syncMetaBot error:', error);
        if (error instanceof callable_1.HttpsError)
            throw error;
        throw new callable_1.HttpsError('internal', error instanceof Error ? error.message : 'Unknown error');
    }
});
exports.setMetaBotEnabled = (0, callable_1.economyOnCall)('setMetaBotEnabled', async (data, auth) => {
    try {
        if (!auth) {
            throw new callable_1.HttpsError('unauthenticated', 'Must be authenticated');
        }
        if (typeof data?.enabled !== 'boolean') {
            throw new callable_1.HttpsError('invalid-argument', 'enabled must be a boolean');
        }
        const uid = auth.uid;
        const enabled = data.enabled;
        const now = Date.now();
        const result = await firebaseAdmin_1.db.runTransaction(async (transaction) => {
            const userRef = firebaseAdmin_1.db.collection('users').doc(uid);
            const userSnap = await transaction.get(userRef);
            if (!userSnap.exists) {
                throw new callable_1.HttpsError('not-found', 'User not found');
            }
            const userData = userSnap.data();
            const expiresAt = userData.metaBotExpiresAt ?? 0;
            if (expiresAt <= now) {
                throw new callable_1.HttpsError('failed-precondition', 'Meta Bot is not purchased');
            }
            transaction.update(userRef, {
                metaBotEnabled: enabled,
                updatedAt: now,
            });
            return {
                success: true,
                message: enabled ? 'Meta Bot enabled' : 'Meta Bot disabled',
                data: { metaBotEnabled: enabled },
            };
        });
        logger_1.logger.info('setMetaBotEnabled completed', { uid, enabled });
        return result;
    }
    catch (error) {
        logger_1.logger.error('setMetaBotEnabled error:', error);
        if (error instanceof callable_1.HttpsError)
            throw error;
        throw new callable_1.HttpsError('internal', error instanceof Error ? error.message : 'Unknown error');
    }
});
/** Hourly sweep: runs daily automation for users with active Meta Bot rental */
exports.processMetaBot = (0, scheduler_1.onSchedule)({
    schedule: 'every 1 hours',
    region: 'us-central1',
}, async () => {
    const now = Date.now();
    const snap = await firebaseAdmin_1.db
        .collection('users')
        .where('metaBotExpiresAt', '>', now)
        .get();
    let processed = 0;
    let ran = 0;
    for (const doc of snap.docs) {
        processed++;
        try {
            const summary = await runMetaBotForUser(doc.id);
            if (!summary.skipped || summary.skipReason !== 'already_ran_today') {
                if (!summary.skipped)
                    ran++;
            }
            if (!summary.skipped) {
                logger_1.logger.info('processMetaBot ran for user', { uid: doc.id, summary });
            }
        }
        catch (err) {
            logger_1.logger.error('processMetaBot failed for user', { uid: doc.id, err });
        }
    }
    if (ran > 0) {
        logger_1.logger.info('processMetaBot batch completed', { processed, ran });
    }
});
//# sourceMappingURL=metaBot.js.map