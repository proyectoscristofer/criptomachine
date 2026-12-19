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
exports.processPendingWithdrawals = exports.getWithdrawalConfig = exports.setWithdrawalPayout = exports.setupWithdrawPin = exports.syncWithdrawals = exports.requestWithdrawal = void 0;
exports.syncUserWithdrawalsPayoutPause = syncUserWithdrawalsPayoutPause;
exports.processDueWithdrawalsForUser = processDueWithdrawalsForUser;
const admin = __importStar(require("firebase-admin"));
const scheduler_1 = require("firebase-functions/v2/scheduler");
const v2_1 = require("firebase-functions/v2");
const callable_1 = require("./callable");
const withdrawalPayout_1 = require("./config/withdrawalPayout");
const security_1 = require("./security");
const withdrawConfig_1 = require("./config/withdrawConfig");
const withdrawalPayouts_1 = require("./withdrawalPayouts");
const vpcEgress_1 = require("./config/vpcEgress");
const telegramNotifications_1 = require("./telegramNotifications");
const withdrawPin_1 = require("./withdrawPin");
function getDb() {
    return admin.firestore();
}
/** Sincroniza la pausa de retiros a nivel de usuario en todos los retiros abiertos sin envío a PayKassa. */
async function syncUserWithdrawalsPayoutPause(uid, paused) {
    const snap = await getDb()
        .collection('withdrawals')
        .where('uid', '==', uid)
        .where('status', 'in', ['pending', 'processing'])
        .get();
    const now = Date.now();
    let updated = 0;
    for (const doc of snap.docs) {
        const data = doc.data();
        if (data.payoutItemId)
            continue;
        if (paused) {
            if (data.payoutUserPaused === true)
                continue;
            await doc.ref.update({
                payoutUserPaused: true,
                payoutUserPausedAt: now,
                updatedAt: now,
            });
            updated++;
            continue;
        }
        if (data.payoutUserPaused !== true)
            continue;
        const patch = {
            payoutUserPaused: admin.firestore.FieldValue.delete(),
            payoutUserPausedAt: admin.firestore.FieldValue.delete(),
            updatedAt: now,
        };
        if (data.liquidityDeferred === true &&
            data.payoutSystemPaused !== true &&
            !data.payoutItemId) {
            patch.payoutRetryAt = now;
        }
        await doc.ref.update(patch);
        updated++;
    }
    return updated;
}
async function initiateAutomatedPayout(withdrawalId, withdrawal) {
    const ref = getDb().collection('withdrawals').doc(withdrawalId);
    try {
        const result = await (0, withdrawalPayouts_1.executeWithdrawalPayout)(withdrawalId, withdrawal);
        if (result === 'deferred')
            return;
    }
    catch (err) {
        const message = err instanceof Error ? err.message : 'Payout submission failed';
        v2_1.logger.error('Automated payout failed', { withdrawalId, message });
        await (0, withdrawalPayouts_1.refundFailedWithdrawal)(ref, message);
        const requestIpHint = /request ip/i.test(message)
            ? ' Configura la IP estática de salida en PayKassa (Request IP) — ver docs/PAYKASSA_SETUP.md.'
            : '';
        throw new callable_1.HttpsError('unavailable', `No se pudo enviar el retiro automático. Tu saldo ha sido reembolsado.${requestIpHint}`);
    }
}
async function processDueWithdrawalsForUser(uid) {
    const snap = await getDb()
        .collection('withdrawals')
        .where('uid', '==', uid)
        .where('status', 'in', ['pending', 'processing'])
        .limit(20)
        .get();
    let updated = 0;
    const now = Date.now();
    for (const doc of snap.docs) {
        const data = doc.data();
        if (data.payoutSystemPaused === true || data.payoutUserPaused === true)
            continue;
        if (data.liquidityDeferred && !data.payoutItemId && (data.payoutRetryAt ?? 0) <= now) {
            try {
                await (0, withdrawalPayouts_1.executeWithdrawalPayout)(doc.id, data);
                updated++;
            }
            catch (err) {
                const message = err instanceof Error ? err.message : 'Payout submission failed';
                v2_1.logger.error('executeWithdrawalPayout failed (user sync)', { id: doc.id, message });
                await (0, withdrawalPayouts_1.refundFailedWithdrawal)(doc.ref, message);
            }
            continue;
        }
        if (!data.payoutItemId)
            continue;
        try {
            await (0, withdrawalPayouts_1.pollProcessingWithdrawal)(doc.id);
            updated++;
        }
        catch (err) {
            v2_1.logger.error('pollProcessingWithdrawal failed', { id: doc.id, err });
        }
    }
    return updated;
}
async function processProcessingWithdrawalsBatch() {
    const snap = await getDb()
        .collection('withdrawals')
        .where('status', 'in', ['pending', 'processing'])
        .limit(50)
        .get();
    let updated = 0;
    for (const doc of snap.docs) {
        const data = doc.data();
        if (data.payoutUserPaused === true)
            continue;
        if (!data.payoutItemId)
            continue;
        try {
            await (0, withdrawalPayouts_1.pollProcessingWithdrawal)(doc.id);
            updated++;
        }
        catch (err) {
            v2_1.logger.error('processProcessingWithdrawalsBatch item failed', { id: doc.id, err });
        }
    }
    return updated;
}
exports.requestWithdrawal = (0, callable_1.economyOnCall)('requestWithdrawal', async (data, auth) => {
    if (!(0, withdrawalPayouts_1.isPayoutAutomationConfigured)()) {
        throw new callable_1.HttpsError('failed-precondition', 'Retiros automáticos no configurados en el servidor. Contacta con soporte.');
    }
    const uid = auth.uid;
    const amountMcm = (0, security_1.round2)(Number(data?.amountMcm));
    const pin = (0, withdrawPin_1.normalizeWithdrawPin)(data?.pin);
    if (!pin) {
        throw new callable_1.HttpsError('invalid-argument', 'Introduce tu PIN de retiro de 6 dígitos.');
    }
    if (!Number.isFinite(amountMcm) || amountMcm < withdrawConfig_1.MIN_WITHDRAW_MCM) {
        throw new callable_1.HttpsError('invalid-argument', `El retiro mínimo es ${withdrawConfig_1.MIN_WITHDRAW_MCM} MCM ($${withdrawConfig_1.MIN_WITHDRAW_MCM} USD).`);
    }
    if (amountMcm > withdrawConfig_1.MAX_WITHDRAW_MCM) {
        throw new callable_1.HttpsError('invalid-argument', `El retiro máximo es ${withdrawConfig_1.MAX_WITHDRAW_MCM.toLocaleString()} MCM.`);
    }
    const feeMcm = (0, withdrawConfig_1.calcWithdrawFee)(amountMcm);
    const netMcm = (0, withdrawConfig_1.calcWithdrawNet)(amountMcm);
    if (netMcm <= 0) {
        throw new callable_1.HttpsError('invalid-argument', 'Monto neto inválido tras comisión.');
    }
    const now = Date.now();
    const processAt = now + withdrawConfig_1.WITHDRAW_PROCESSING_MS;
    const result = await getDb().runTransaction(async (tx) => {
        const userRef = getDb().collection('users').doc(uid);
        const userSnap = await tx.get(userRef);
        if (!userSnap.exists) {
            throw new callable_1.HttpsError('not-found', 'Usuario no encontrado');
        }
        const user = userSnap.data();
        const pinUpdates = {};
        if (!user.withdrawPinHash) {
            pinUpdates.withdrawPinHash = (0, withdrawPin_1.hashWithdrawPin)(pin);
            pinUpdates.withdrawPinSetAt = now;
        }
        else if (!(0, withdrawPin_1.verifyWithdrawPin)(pin, user.withdrawPinHash)) {
            throw new callable_1.HttpsError('failed-precondition', 'PIN de retiro incorrecto.');
        }
        const withdrawEligibility = (0, withdrawConfig_1.resolveWithdrawEligibility)(user, now);
        if (!withdrawEligibility.allowed) {
            if (withdrawEligibility.reason === 'withdrawals_blocked') {
                throw new callable_1.HttpsError('failed-precondition', 'Los retiros están bloqueados para esta cuenta.');
            }
            throw new callable_1.HttpsError('failed-precondition', `Las cuentas nuevas pueden retirar tras ${withdrawConfig_1.WITHDRAW_NEW_ACCOUNT_LOCK_DAYS} días. Te faltan ${withdrawEligibility.lock.daysRemaining} día(s).`);
        }
        if (user.balance < amountMcm) {
            throw new callable_1.HttpsError('failed-precondition', 'Saldo insuficiente para este retiro.');
        }
        const windowStart = now - withdrawConfig_1.WITHDRAW_WINDOW_MS;
        const recentWithdrawalsSnap = await tx.get(getDb()
            .collection('withdrawals')
            .where('uid', '==', uid)
            .where('requestedAt', '>=', windowStart));
        const recentWithdrawals = recentWithdrawalsSnap.docs.map((doc) => {
            const row = doc.data();
            return {
                requestedAt: row.requestedAt,
                status: row.status,
                amountMcm: row.amountMcm,
            };
        });
        const rateLimit = (0, withdrawConfig_1.getWithdrawRateLimitStatus)(recentWithdrawals, now);
        if (!rateLimit.allowed) {
            const nextDate = rateLimit.nextAvailableAt
                ? new Date(rateLimit.nextAvailableAt).toISOString().slice(0, 10)
                : '';
            throw new callable_1.HttpsError('failed-precondition', `Límite de retiros alcanzado (${withdrawConfig_1.WITHDRAW_MAX_PER_WINDOW} cada ${withdrawConfig_1.WITHDRAW_WINDOW_DAYS} días). Próximo disponible: ${nextDate}.`);
        }
        const dayStart = now - withdrawConfig_1.WITHDRAW_DAILY_WINDOW_MS;
        const dailyTotal = recentWithdrawals.reduce((sum, entry) => {
            if (entry.requestedAt < dayStart || !(0, withdrawConfig_1.countsTowardWithdrawLimit)(entry.status)) {
                return sum;
            }
            return (0, security_1.round2)(sum + entry.amountMcm);
        }, 0);
        if ((0, security_1.round2)(dailyTotal + amountMcm) > withdrawConfig_1.MAX_DAILY_WITHDRAW_MCM) {
            throw new callable_1.HttpsError('failed-precondition', withdrawConfig_1.WITHDRAW_DAILY_LIMIT_MESSAGE);
        }
        const payoutNetwork = user.withdrawalNetwork;
        const payoutAddress = user.withdrawalAddress?.trim();
        if (!payoutNetwork ||
            !payoutAddress ||
            !(0, withdrawalPayout_1.isWithdrawalNetworkId)(payoutNetwork) ||
            !(0, withdrawalPayout_1.validateWithdrawalAddress)(payoutNetwork, payoutAddress)) {
            throw new callable_1.HttpsError('failed-precondition', 'Configura una dirección de retiro válida en tu cuenta antes de retirar.');
        }
        const newBalance = (0, security_1.round2)(user.balance - amountMcm);
        const withdrawalRef = getDb().collection('withdrawals').doc();
        const withdrawal = {
            uid,
            amountMcm,
            feeMcm,
            netMcm,
            feeRate: withdrawConfig_1.WITHDRAW_FEE_RATE,
            status: 'pending',
            balanceAfter: newBalance,
            requestedAt: now,
            processAt,
            payoutNetwork,
            payoutAddress,
            ...(user.withdrawalsPayoutPaused === true
                ? { payoutUserPaused: true, payoutUserPausedAt: now }
                : {}),
            createdAt: now,
            updatedAt: now,
        };
        tx.update(userRef, { balance: newBalance, updatedAt: now, ...pinUpdates });
        tx.set(withdrawalRef, withdrawal);
        const ledgerRef = getDb().collection('economy_ledger').doc();
        tx.set(ledgerRef, {
            uid,
            action: 'withdrawalRequested',
            type: 'withdrawal',
            amount: amountMcm,
            feeMcm,
            netMcm,
            balanceAfter: newBalance,
            withdrawalId: withdrawalRef.id,
            processAt,
            ts: now,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        return {
            withdrawalId: withdrawalRef.id,
            newBalance,
            withdrawal,
        };
    });
    await initiateAutomatedPayout(result.withdrawalId, result.withdrawal);
    const delayNote = withdrawConfig_1.WITHDRAW_PROCESSING_MS > 0
        ? ` Envío automático en ~${withdrawConfig_1.WITHDRAW_PROCESSING_MS / (60 * 60 * 1000)} h.`
        : ' Envío automático inmediato.';
    return {
        success: true,
        message: `Retiro enviado: recibirás ~${netMcm.toFixed(2)} USD en crypto (comisión ${feeMcm.toFixed(2)} MCM).${delayNote}`,
        data: {
            withdrawalId: result.withdrawalId,
            amountMcm,
            feeMcm,
            netMcm,
            newBalance: result.newBalance,
            processAt: result.withdrawal.processAt,
            status: 'processing',
        },
    };
}, { secrets: [...telegramNotifications_1.TELEGRAM_PAYOUT_NOTIFY_SECRETS], vpcEgress: true });
exports.syncWithdrawals = (0, callable_1.economyOnCall)('syncWithdrawals', async (_data, auth) => {
    const updated = await processDueWithdrawalsForUser(auth.uid);
    return {
        success: true,
        message: updated > 0
            ? `Estado de ${updated} retiro(s) actualizado.`
            : 'No hay retiros en proceso para sincronizar.',
        data: { completed: updated },
    };
}, { secrets: [...telegramNotifications_1.TELEGRAM_PAYOUT_NOTIFY_SECRETS], vpcEgress: true });
exports.setupWithdrawPin = (0, callable_1.userOnCall)(async (data, auth) => {
    const pin = (0, withdrawPin_1.normalizeWithdrawPin)(data?.pin);
    if (!pin) {
        throw new callable_1.HttpsError('invalid-argument', 'El PIN debe tener 6 dígitos numéricos.');
    }
    const uid = auth.uid;
    const userRef = getDb().collection('users').doc(uid);
    const userSnap = await userRef.get();
    if (!userSnap.exists) {
        throw new callable_1.HttpsError('not-found', 'Usuario no encontrado');
    }
    const user = userSnap.data();
    if (user.withdrawPinHash) {
        throw new callable_1.HttpsError('failed-precondition', 'Ya tienes un PIN de retiro configurado.');
    }
    const now = Date.now();
    await userRef.update({
        withdrawPinHash: (0, withdrawPin_1.hashWithdrawPin)(pin),
        withdrawPinSetAt: now,
        updatedAt: now,
    });
    return {
        success: true,
        message: 'PIN de retiro creado.',
        data: { hasWithdrawPin: true },
    };
});
exports.setWithdrawalPayout = (0, callable_1.userOnCall)(async (data, auth) => {
    const uid = auth.uid;
    const network = String(data?.network ?? '').trim();
    const address = String(data?.address ?? '').trim();
    if (!(0, withdrawalPayout_1.isWithdrawalNetworkId)(network)) {
        throw new callable_1.HttpsError('invalid-argument', 'Red de retiro no válida.');
    }
    if (!(0, withdrawalPayout_1.validateWithdrawalAddress)(network, address)) {
        throw new callable_1.HttpsError('invalid-argument', 'Dirección de retiro no válida para la red seleccionada.');
    }
    const now = Date.now();
    await getDb().collection('users').doc(uid).update({
        withdrawalNetwork: network,
        withdrawalAddress: address,
        updatedAt: now,
    });
    return {
        success: true,
        message: 'Dirección de retiro guardada.',
        data: { network, address },
    };
});
exports.getWithdrawalConfig = (0, callable_1.economyOnCall)('getWithdrawalConfig', async (_data, auth) => {
    const userSnap = await getDb().collection('users').doc(auth.uid).get();
    const userData = userSnap.exists
        ? userSnap.data()
        : undefined;
    const withdrawEligibility = (0, withdrawConfig_1.resolveWithdrawEligibility)({
        createdAt: userData?.createdAt,
        withdrawalsBlocked: userData?.withdrawalsBlocked,
        withdrawBypassNewAccountLock: userData?.withdrawBypassNewAccountLock,
    });
    const windowStart = Date.now() - withdrawConfig_1.WITHDRAW_WINDOW_MS;
    const recentSnap = await getDb()
        .collection('withdrawals')
        .where('uid', '==', auth.uid)
        .where('requestedAt', '>=', windowStart)
        .get();
    const rateLimit = (0, withdrawConfig_1.getWithdrawRateLimitStatus)(recentSnap.docs.map((doc) => {
        const row = doc.data();
        return { requestedAt: row.requestedAt, status: row.status };
    }));
    return {
        success: true,
        message: 'OK',
        data: {
            minWithdrawMcm: withdrawConfig_1.MIN_WITHDRAW_MCM,
            feeRate: withdrawConfig_1.WITHDRAW_FEE_RATE,
            processingMs: withdrawConfig_1.WITHDRAW_PROCESSING_MS,
            maxWithdrawMcm: withdrawConfig_1.MAX_WITHDRAW_MCM,
            automated: (0, withdrawalPayouts_1.isPayoutAutomationConfigured)(),
            newAccountLockMs: withdrawConfig_1.WITHDRAW_NEW_ACCOUNT_LOCK_MS,
            withdrawAllowed: withdrawEligibility.allowed && rateLimit.allowed,
            withdrawUnlockAt: withdrawEligibility.lock.unlockAt,
            withdrawDaysRemaining: withdrawEligibility.lock.daysRemaining,
            withdrawalsBlocked: withdrawEligibility.withdrawalsBlocked,
            bypassNewAccountLock: withdrawEligibility.bypassNewAccountLock,
            withdrawLimit: rateLimit.limit,
            withdrawWindowDays: rateLimit.windowDays,
            withdrawCountInWindow: rateLimit.count,
            withdrawNextAvailableAt: rateLimit.nextAvailableAt,
            hasWithdrawPin: Boolean(userData?.withdrawPinHash),
        },
    };
}, { secrets: [...withdrawalPayouts_1.PAYKASSA_WITHDRAWAL_SECRETS] });
/** Sincroniza estado de retiros en proceso con PayKassa */
exports.processPendingWithdrawals = (0, scheduler_1.onSchedule)({
    schedule: 'every 5 minutes',
    region: 'us-central1',
    secrets: [...telegramNotifications_1.TELEGRAM_PAYOUT_NOTIFY_SECRETS],
    ...(0, vpcEgress_1.getVpcEgressOptions)(),
}, async () => {
    const polled = await processProcessingWithdrawalsBatch();
    const retried = await (0, withdrawalPayouts_1.processDeferredWithdrawalsBatch)();
    if (polled > 0 || retried > 0) {
        v2_1.logger.info('processPendingWithdrawals', { polled, retried });
    }
});
//# sourceMappingURL=withdrawals.js.map