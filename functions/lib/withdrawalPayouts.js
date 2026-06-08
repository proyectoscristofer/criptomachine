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
exports.nowPaymentsPayoutWebhook = void 0;
exports.isPayoutAutomationConfigured = isPayoutAutomationConfigured;
exports.submitWithdrawalToNowPayments = submitWithdrawalToNowPayments;
exports.markWithdrawalCompleted = markWithdrawalCompleted;
exports.refundFailedWithdrawal = refundFailedWithdrawal;
exports.syncWithdrawalPayoutStatus = syncWithdrawalPayoutStatus;
exports.pollProcessingWithdrawal = pollProcessingWithdrawal;
const admin = __importStar(require("firebase-admin"));
const https_1 = require("firebase-functions/v2/https");
const v2_1 = require("firebase-functions/v2");
const otplib_1 = require("otplib");
const withdrawPayoutConfig_1 = require("./config/withdrawPayoutConfig");
const nowpayments_1 = require("./nowpayments");
const security_1 = require("./security");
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
function payout2faCode() {
    const secret = (0, nowpayments_1.getNowPaymentsPayout2faSecret)();
    if (!secret) {
        throw new Error('NOWPAYMENTS_PAYOUT_2FA_SECRET not configured');
    }
    return (0, otplib_1.generateSync)({ secret });
}
function isPayoutAutomationConfigured() {
    return Boolean(process.env.NOWPAYMENTS_API_KEY?.trim() &&
        process.env.NOWPAYMENTS_EMAIL?.trim() &&
        process.env.NOWPAYMENTS_PASSWORD?.trim() &&
        process.env.NOWPAYMENTS_PAYOUT_2FA_SECRET?.trim());
}
async function submitWithdrawalToNowPayments(withdrawalId, withdrawal, executeAtMs) {
    const network = withdrawal.payoutNetwork;
    const address = withdrawal.payoutAddress?.trim();
    if (!network || !address) {
        throw new Error('Missing payout address');
    }
    const currency = withdrawPayoutConfig_1.WITHDRAWAL_NETWORK_CURRENCY[network];
    if (!currency) {
        throw new Error(`Unsupported payout network: ${network}`);
    }
    const jwt = await (0, nowpayments_1.authenticateNowPayments)();
    const executeAt = new Date(executeAtMs).toISOString();
    const callbackUrl = (0, nowpayments_1.getPayoutWebhookUrl)();
    const created = await (0, nowpayments_1.createNowPayout)({
        ipn_callback_url: callbackUrl,
        execute_at: executeAt,
        interval: 'ONETIME',
        withdrawals: [
            {
                address,
                currency,
                fiat_amount: withdrawal.netMcm,
                fiat_currency: 'usd',
                ipn_callback_url: callbackUrl,
                unique_external_id: withdrawalId,
                payout_description: `Cripto Machine withdrawal ${withdrawalId}`,
            },
        ],
    }, jwt);
    const item = created.withdrawals[0];
    if (!item?.id) {
        throw new Error('NOWPayments payout missing withdrawal item id');
    }
    const verificationCode = payout2faCode();
    await (0, nowpayments_1.verifyNowPayout)(created.id, verificationCode, jwt);
    return {
        batchId: created.id,
        payoutItemId: item.id,
        payoutStatus: item.status,
    };
}
async function markWithdrawalCompleted(withdrawalRef, data, opts) {
    const now = Date.now();
    return getDb().runTransaction(async (tx) => {
        const snap = await tx.get(withdrawalRef);
        if (!snap.exists)
            return false;
        const current = snap.data();
        if (current.status === 'completed' || current.status === 'failed')
            return false;
        tx.update(withdrawalRef, {
            status: 'completed',
            completedAt: now,
            updatedAt: now,
            payoutStatus: opts?.payoutStatus ?? current.payoutStatus,
            payoutTxHash: opts?.txHash ?? current.payoutTxHash,
        });
        const ledgerRef = getDb().collection('economy_ledger').doc();
        tx.set(ledgerRef, {
            uid: data.uid,
            action: 'withdrawalCompleted',
            type: 'withdrawal',
            amount: data.amountMcm,
            feeMcm: data.feeMcm,
            netMcm: data.netMcm,
            withdrawalId: withdrawalRef.id,
            payoutTxHash: opts?.txHash,
            ts: now,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        return true;
    });
}
async function refundFailedWithdrawal(withdrawalRef, reason, payoutStatus) {
    const now = Date.now();
    return getDb().runTransaction(async (tx) => {
        const snap = await tx.get(withdrawalRef);
        if (!snap.exists)
            return false;
        const data = snap.data();
        if (data.status === 'completed' || data.status === 'failed')
            return false;
        const userRef = getDb().collection('users').doc(data.uid);
        const userSnap = await tx.get(userRef);
        if (userSnap.exists) {
            const balance = userSnap.data().balance ?? 0;
            tx.update(userRef, {
                balance: (0, security_1.round2)(balance + data.amountMcm),
                updatedAt: now,
            });
        }
        tx.update(withdrawalRef, {
            status: 'failed',
            failureReason: reason.slice(0, 500),
            payoutStatus,
            updatedAt: now,
            refundedAt: now,
        });
        const ledgerRef = getDb().collection('economy_ledger').doc();
        tx.set(ledgerRef, {
            uid: data.uid,
            action: 'withdrawalFailedRefund',
            type: 'withdrawal',
            amount: data.amountMcm,
            feeMcm: data.feeMcm,
            netMcm: data.netMcm,
            withdrawalId: withdrawalRef.id,
            reason,
            ts: now,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        return true;
    });
}
async function syncWithdrawalPayoutStatus(withdrawalId, remoteStatus, txHash) {
    const ref = getDb().collection('withdrawals').doc(withdrawalId);
    const snap = await ref.get();
    if (!snap.exists)
        return 'unchanged';
    const data = snap.data();
    const status = remoteStatus.toUpperCase();
    if (withdrawPayoutConfig_1.PAYOUT_FINISHED_STATUSES.has(status) || withdrawPayoutConfig_1.PAYOUT_FINISHED_STATUSES.has(remoteStatus)) {
        const ok = await markWithdrawalCompleted(ref, data, {
            txHash: txHash ?? undefined,
            payoutStatus: remoteStatus,
        });
        return ok ? 'completed' : 'unchanged';
    }
    if (withdrawPayoutConfig_1.PAYOUT_FAILED_STATUSES.has(status) || withdrawPayoutConfig_1.PAYOUT_FAILED_STATUSES.has(remoteStatus)) {
        const ok = await refundFailedWithdrawal(ref, `Payout ${remoteStatus}`, remoteStatus);
        return ok ? 'failed' : 'unchanged';
    }
    await ref.update({
        payoutStatus: remoteStatus,
        updatedAt: Date.now(),
    });
    return 'unchanged';
}
async function pollProcessingWithdrawal(withdrawalId) {
    const ref = getDb().collection('withdrawals').doc(withdrawalId);
    const snap = await ref.get();
    if (!snap.exists)
        return;
    const data = snap.data();
    if (data.status !== 'processing' || !data.payoutItemId)
        return;
    const remote = await (0, nowpayments_1.getNowPayoutStatus)(data.payoutItemId);
    await syncWithdrawalPayoutStatus(withdrawalId, remote.status, remote.hash);
}
async function findWithdrawalIdFromIpn(body) {
    const external = body.unique_external_id;
    if (typeof external === 'string' && external.trim())
        return external.trim();
    const payoutItemId = body.id;
    if (typeof payoutItemId === 'string' || typeof payoutItemId === 'number') {
        const snap = await getDb()
            .collection('withdrawals')
            .where('payoutItemId', '==', String(payoutItemId))
            .limit(1)
            .get();
        if (!snap.empty)
            return snap.docs[0].id;
    }
    return null;
}
exports.nowPaymentsPayoutWebhook = (0, https_1.onRequest)({
    cors: false,
    invoker: 'public',
    region: 'us-central1',
    secrets: [...NOWPAYMENTS_WITHDRAWAL_SECRETS],
}, async (req, res) => {
    if (req.method !== 'POST') {
        res.status(405).send('Method not allowed');
        return;
    }
    const body = req.body;
    const sig = req.get('x-nowpayments-sig');
    if (!(0, nowpayments_1.verifyNowPaymentsSignature)(body, sig)) {
        v2_1.logger.warn('Payout IPN signature invalid');
        res.status(401).send('Invalid signature');
        return;
    }
    const withdrawalId = await findWithdrawalIdFromIpn(body);
    const status = String(body.status ?? '');
    const txHash = body.hash != null ? String(body.hash) : null;
    if (!withdrawalId || !status) {
        res.status(400).send('Missing withdrawal reference or status');
        return;
    }
    try {
        await syncWithdrawalPayoutStatus(withdrawalId, status, txHash);
        res.status(200).send('OK');
    }
    catch (err) {
        v2_1.logger.error('Payout IPN handler error', { withdrawalId, err });
        res.status(500).send('Error');
    }
});
//# sourceMappingURL=withdrawalPayouts.js.map