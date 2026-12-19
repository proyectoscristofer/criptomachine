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
const metaBot_1 = require("./config/metaBot");
const firebaseAdmin_1 = require("./firebaseAdmin");
const farmJobs_1 = require("./farmJobs");
const farmAutomation_1 = require("./farmAutomation");
function isMetaBotEnabled(enabled) {
    return enabled !== false;
}
function runBotActions(userData, farmData, now) {
    const result = (0, farmAutomation_1.runFarmAutomationActions)({
        balance: userData.balance,
        coupons: userData.coupons,
        updatedAt: userData.updatedAt,
        metaBotLastRunAt: userData.metaBotLastRunAt,
    }, farmData, now, { chargeServiceFee: true });
    return {
        user: { ...userData, ...result.user },
        farm: result.farm,
        summary: result.summary,
    };
}
async function runMetaBotForUser(uid) {
    const now = Date.now();
    if (await (0, farmJobs_1.hasActiveFarmWorker)(uid)) {
        return { skipped: true, skipReason: 'farm_worker_active' };
    }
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
        const shouldPersist = !summary.skipped ||
            (summary.energyPaid ?? 0) > 0 ||
            (summary.repaired ?? 0) > 0 ||
            user.balance !== userData.balance ||
            user.coupons !== userData.coupons;
        if (shouldPersist) {
            const userPatch = {
                balance: user.balance,
                coupons: user.coupons,
                updatedAt: user.updatedAt,
            };
            if (summary.cooldownAdvanced && user.metaBotLastRunAt != null) {
                userPatch.metaBotLastRunAt = user.metaBotLastRunAt;
            }
            transaction.update(userRef, userPatch);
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
        if (summary.skipped && summary.skipReason === 'nothing_to_claim') {
            return {
                success: true,
                message: 'Meta Bot: no hay acciones pendientes en la granja',
                data: { summary },
            };
        }
        const parts = [];
        if ((summary.repaired ?? 0) > 0) {
            parts.push(`repair ${summary.repaired} (${summary.repairCostTotal} MCM)`);
        }
        if ((summary.energyPaid ?? 0) > 0) {
            parts.push(`energy ${summary.energyCost} MCM (${summary.energyPaid} machines)`);
        }
        if ((summary.rewardsClaimed ?? 0) > 0) {
            parts.push(`claim ${summary.rewardsClaimed} MCM`);
        }
        const detail = parts.length ? parts.join(' · ') : 'completed';
        return {
            success: true,
            message: summary.skipped ? 'Meta Bot already ran today' : `Meta Bot: ${detail}`,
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
            if (!summary.skipped)
                ran++;
            if (!summary.skipped || (summary.energyPaid ?? 0) > 0 || (summary.repaired ?? 0) > 0) {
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