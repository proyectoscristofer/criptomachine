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
exports.processPendingWithdrawals = exports.getWithdrawalConfig = exports.setWithdrawalPayout = exports.syncWithdrawals = exports.requestWithdrawal = void 0;
exports.processDueWithdrawalsForUser = processDueWithdrawalsForUser;
const admin = __importStar(require("firebase-admin"));
const scheduler_1 = require("firebase-functions/v2/scheduler");
const v2_1 = require("firebase-functions/v2");
const callable_1 = require("./callable");
const withdrawalPayout_1 = require("./config/withdrawalPayout");
const security_1 = require("./security");
const withdrawConfig_1 = require("./config/withdrawConfig");
const withdrawalPayouts_1 = require("./withdrawalPayouts");
/** Incluye payout tras: firebase functions:secrets:set NOWPAYMENTS_EMAIL|PASSWORD|PAYOUT_2FA_SECRET */
const NOWPAYMENTS_WITHDRAWAL_SECRETS = [
    'NOWPAYMENTS_API_KEY',
    'NOWPAYMENTS_IPN_SECRET',
    'NOWPAYMENTS_SANDBOX',
    'NOWPAYMENTS_EMAIL',
    'NOWPAYMENTS_PASSWORD',
    'NOWPAYMENTS_PAYOUT_2FA_SECRET',
];
function getDb() {
    return admin.firestore();
}
async function initiateAutomatedPayout(withdrawalId, withdrawal) {
    const ref = getDb().collection('withdrawals').doc(withdrawalId);
    try {
        const payout = await (0, withdrawalPayouts_1.submitWithdrawalToNowPayments)(withdrawalId, withdrawal, withdrawal.processAt);
        await ref.update({
            status: 'processing',
            payoutBatchId: payout.batchId,
            payoutItemId: payout.payoutItemId,
            payoutStatus: payout.payoutStatus,
            updatedAt: Date.now(),
        });
    }
    catch (err) {
        const message = err instanceof Error ? err.message : 'Payout submission failed';
        v2_1.logger.error('Automated payout failed', { withdrawalId, message });
        await (0, withdrawalPayouts_1.refundFailedWithdrawal)(ref, message);
        throw new callable_1.HttpsError('unavailable', 'No se pudo enviar el retiro automático. Tu saldo ha sido reembolsado. Inténtalo más tarde.');
    }
}
async function processDueWithdrawalsForUser(uid) {
    const snap = await getDb()
        .collection('withdrawals')
        .where('uid', '==', uid)
        .where('status', '==', 'processing')
        .limit(20)
        .get();
    let updated = 0;
    for (const doc of snap.docs) {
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
        .where('status', '==', 'processing')
        .limit(50)
        .get();
    let updated = 0;
    for (const doc of snap.docs) {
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
        if (user.balance < amountMcm) {
            throw new callable_1.HttpsError('failed-precondition', 'Saldo insuficiente para este retiro.');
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
            createdAt: now,
            updatedAt: now,
        };
        tx.update(userRef, { balance: newBalance, updatedAt: now });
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
    const hours = withdrawConfig_1.WITHDRAW_PROCESSING_MS / (60 * 60 * 1000);
    return {
        success: true,
        message: `Retiro enviado: recibirás ~${netMcm.toFixed(2)} USD en crypto (comisión ${feeMcm.toFixed(2)} MCM). Envío automático en ~${hours} h.`,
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
}, { secrets: [...NOWPAYMENTS_WITHDRAWAL_SECRETS] });
exports.syncWithdrawals = (0, callable_1.economyOnCall)('syncWithdrawals', async (_data, auth) => {
    const updated = await processDueWithdrawalsForUser(auth.uid);
    return {
        success: true,
        message: updated > 0
            ? `Estado de ${updated} retiro(s) actualizado.`
            : 'No hay retiros en proceso para sincronizar.',
        data: { completed: updated },
    };
}, { secrets: [...NOWPAYMENTS_WITHDRAWAL_SECRETS] });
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
exports.getWithdrawalConfig = (0, callable_1.economyOnCall)('getWithdrawalConfig', async () => ({
    success: true,
    message: 'OK',
    data: {
        minWithdrawMcm: withdrawConfig_1.MIN_WITHDRAW_MCM,
        feeRate: withdrawConfig_1.WITHDRAW_FEE_RATE,
        processingMs: withdrawConfig_1.WITHDRAW_PROCESSING_MS,
        maxWithdrawMcm: withdrawConfig_1.MAX_WITHDRAW_MCM,
        automated: (0, withdrawalPayouts_1.isPayoutAutomationConfigured)(),
    },
}));
/** Sincroniza estado de retiros en proceso con NOWPayments */
exports.processPendingWithdrawals = (0, scheduler_1.onSchedule)({
    schedule: 'every 5 minutes',
    region: 'us-central1',
    secrets: [...NOWPAYMENTS_WITHDRAWAL_SECRETS],
}, async () => {
    const n = await processProcessingWithdrawalsBatch();
    if (n > 0) {
        v2_1.logger.info('processPendingWithdrawals polled', { count: n });
    }
});
//# sourceMappingURL=withdrawals.js.map