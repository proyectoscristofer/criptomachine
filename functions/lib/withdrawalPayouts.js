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
exports.PAYKASSA_WITHDRAWAL_SECRETS = void 0;
exports.isPayoutAutomationConfigured = isPayoutAutomationConfigured;
exports.getPayoutAutomationDiagnostics = getPayoutAutomationDiagnostics;
exports.isInsufficientLiquidityError = isInsufficientLiquidityError;
exports.deferWithdrawalForLiquidity = deferWithdrawalForLiquidity;
exports.executeWithdrawalPayout = executeWithdrawalPayout;
exports.processDeferredWithdrawalsBatch = processDeferredWithdrawalsBatch;
exports.submitWithdrawalToPaykassa = submitWithdrawalToPaykassa;
exports.markWithdrawalCompleted = markWithdrawalCompleted;
exports.refundFailedWithdrawal = refundFailedWithdrawal;
exports.syncWithdrawalPayoutStatus = syncWithdrawalPayoutStatus;
exports.pollProcessingWithdrawal = pollProcessingWithdrawal;
const admin = __importStar(require("firebase-admin"));
const v2_1 = require("firebase-functions/v2");
const withdrawPayoutConfig_1 = require("./config/withdrawPayoutConfig");
const paykassa_1 = require("./paykassa");
const security_1 = require("./security");
const withdrawConfig_1 = require("./config/withdrawConfig");
const custodyBalance_1 = require("./custodyBalance");
const telegramNotifications_1 = require("./telegramNotifications");
const userNotifications_1 = require("./userNotifications");
/** Firebase/GCP egress path — secrets de PayKassa (SCI + API). */
exports.PAYKASSA_WITHDRAWAL_SECRETS = [...paykassa_1.PAYKASSA_SECRETS];
function getDb() {
    return admin.firestore();
}
function isPayoutAutomationConfigured() {
    return (0, paykassa_1.getPaykassaAutomationDiagnostics)().configured;
}
function getPayoutAutomationDiagnostics() {
    return (0, paykassa_1.getPaykassaAutomationDiagnostics)();
}
const INSUFFICIENT_LIQUIDITY_RE = /insufficient|not enough|low balance|balance too low|exceeds balance|insufficient funds|fondos insuficientes|saldo insuficiente/i;
function isInsufficientLiquidityError(message) {
    return INSUFFICIENT_LIQUIDITY_RE.test(message);
}
async function deferWithdrawalForLiquidity(withdrawalRef, withdrawalId, withdrawal, reason) {
    const now = Date.now();
    const retryAt = now + withdrawConfig_1.WITHDRAW_PAYOUT_RETRY_MS;
    const isRetry = withdrawal.liquidityDeferred === true;
    const retryCount = (withdrawal.payoutRetryCount ?? 0) + (isRetry ? 1 : 0);
    await withdrawalRef.update({
        status: 'processing',
        liquidityDeferred: true,
        payoutDeferredReason: reason.slice(0, 500),
        payoutRetryAt: retryAt,
        payoutRetryCount: retryCount,
        updatedAt: now,
    });
    if (!withdrawal.liquidityNotifySent) {
        await withdrawalRef.update({ liquidityNotifySent: true, updatedAt: Date.now() });
        (0, telegramNotifications_1.fireTelegramNotify)(() => (0, telegramNotifications_1.notifyWithdrawalLiquidityDeferred)(withdrawalId, withdrawal, {
            retryAt,
            reason,
        }), 'liquidityDeferred');
    }
    v2_1.logger.info('Withdrawal deferred for pool liquidity', {
        withdrawalId,
        retryAt,
        retryCount,
    });
}
async function executeWithdrawalPayout(withdrawalId, withdrawal) {
    if (withdrawal.payoutSystemPaused === true) {
        v2_1.logger.info('Withdrawal payout skipped: paused by operator', { withdrawalId });
        return 'deferred';
    }
    if (withdrawal.payoutUserPaused === true) {
        v2_1.logger.info('Withdrawal payout skipped: user account paused by operator', { withdrawalId });
        return 'deferred';
    }
    const ref = getDb().collection('withdrawals').doc(withdrawalId);
    const network = withdrawal.payoutNetwork;
    if (network) {
        const canPay = await (0, custodyBalance_1.canPayoutWithdrawal)(withdrawal.netMcm, network);
        if (!canPay) {
            await deferWithdrawalForLiquidity(ref, withdrawalId, withdrawal, 'Liquidez insuficiente en el pool de custodia');
            return 'deferred';
        }
    }
    try {
        const created = await submitWithdrawalToPaykassa(withdrawalId, withdrawal);
        const txUrl = (0, paykassa_1.getPaykassaPayoutTxUrl)(created);
        await ref.update({
            status: 'processing',
            liquidityDeferred: admin.firestore.FieldValue.delete(),
            payoutRetryAt: admin.firestore.FieldValue.delete(),
            payoutDeferredReason: admin.firestore.FieldValue.delete(),
            payoutBatchId: created.transaction,
            payoutItemId: created.transaction,
            payoutStatus: created.txid ? 'completed' : 'pending',
            ...(txUrl ? { payoutTxHash: txUrl } : {}),
            updatedAt: Date.now(),
        });
        await syncWithdrawalPayoutStatus(withdrawalId, {
            status: created.txid ? 'completed' : 'pending',
            tx_id: created.txid ? [created.txid] : undefined,
            tx_url: txUrl,
        });
        return 'submitted';
    }
    catch (err) {
        const message = err instanceof Error ? err.message : 'Payout submission failed';
        if (isInsufficientLiquidityError(message)) {
            await deferWithdrawalForLiquidity(ref, withdrawalId, withdrawal, message);
            return 'deferred';
        }
        throw err;
    }
}
async function processDeferredWithdrawalsBatch() {
    const now = Date.now();
    const snap = await getDb()
        .collection('withdrawals')
        .where('liquidityDeferred', '==', true)
        .limit(50)
        .get();
    let updated = 0;
    for (const doc of snap.docs) {
        const data = doc.data();
        if (data.status !== 'pending' && data.status !== 'processing')
            continue;
        if (data.payoutItemId)
            continue;
        if (data.payoutSystemPaused === true || data.payoutUserPaused === true)
            continue;
        if ((data.payoutRetryAt ?? 0) > now)
            continue;
        try {
            await executeWithdrawalPayout(doc.id, data);
            updated++;
        }
        catch (err) {
            const message = err instanceof Error ? err.message : 'Payout submission failed';
            v2_1.logger.error('Deferred withdrawal payout failed', { id: doc.id, message });
            await refundFailedWithdrawal(doc.ref, message);
        }
    }
    return updated;
}
async function submitWithdrawalToPaykassa(withdrawalId, withdrawal) {
    const network = withdrawal.payoutNetwork;
    const address = withdrawal.payoutAddress?.trim();
    if (!network || !address) {
        throw new Error('Missing payout address');
    }
    const systemId = withdrawPayoutConfig_1.WITHDRAWAL_NETWORK_PAYOUT[network];
    const currency = withdrawPayoutConfig_1.WITHDRAWAL_NETWORK_CURRENCY[network];
    if (!systemId || !currency) {
        throw new Error(`Unsupported payout network: ${network}`);
    }
    const amountCrypto = await (0, paykassa_1.convertUsdToPaykassaCrypto)(systemId, currency, withdrawal.netMcm);
    return (0, paykassa_1.createPaykassaPayout)({
        systemId,
        currency,
        address,
        amountCrypto,
    });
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
    }).then(async (updated) => {
        if (updated) {
            await (0, userNotifications_1.createUserNotification)({
                uid: data.uid,
                type: 'withdrawal_completed',
                params: {
                    amount: data.amountMcm,
                    netMcm: data.netMcm,
                },
            });
        }
        return updated;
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
        return data;
    }).then(async (refundedUser) => {
        if (refundedUser) {
            await (0, userNotifications_1.createUserNotification)({
                uid: refundedUser.uid,
                type: 'withdrawal_failed',
                params: {
                    amount: refundedUser.amountMcm,
                    reason: reason.slice(0, 120),
                },
            });
        }
        return Boolean(refundedUser);
    });
}
async function syncWithdrawalPayoutStatus(withdrawalId, remote) {
    const ref = getDb().collection('withdrawals').doc(withdrawalId);
    const snap = await ref.get();
    if (!snap.exists)
        return 'unchanged';
    const data = snap.data();
    const remoteStatus = remote.status;
    const status = remoteStatus.toLowerCase();
    if ((0, withdrawPayoutConfig_1.isPaykassaWithdrawalFinished)(remote)) {
        const txHash = getPaykassaSnapshotTxUrl(remote);
        const ok = await markWithdrawalCompleted(ref, data, {
            txHash,
            payoutStatus: remoteStatus,
        });
        if (ok) {
            (0, telegramNotifications_1.fireTelegramNotify)(() => (0, telegramNotifications_1.notifyWithdrawalCompleted)(withdrawalId, {
                ...data,
                payoutTxHash: txHash ?? data.payoutTxHash,
                payoutStatus: remoteStatus,
            }), 'withdrawal');
        }
        return ok ? 'completed' : 'unchanged';
    }
    if (withdrawPayoutConfig_1.PAYOUT_FAILED_STATUSES.has(status) || withdrawPayoutConfig_1.PAYOUT_FAILED_STATUSES.has(remoteStatus)) {
        const ok = await refundFailedWithdrawal(ref, `Payout ${remoteStatus}`, remoteStatus);
        return ok ? 'failed' : 'unchanged';
    }
    const txUrl = getPaykassaSnapshotTxUrl(remote);
    await ref.update({
        payoutStatus: remoteStatus,
        ...(txUrl ? { payoutTxHash: txUrl } : {}),
        updatedAt: Date.now(),
    });
    return 'unchanged';
}
function getPaykassaSnapshotTxUrl(op) {
    const direct = op.tx_url?.trim();
    if (direct)
        return direct;
    if (Array.isArray(op.tx)) {
        for (const row of op.tx) {
            const url = row.tx_url?.trim() || row.url?.trim();
            if (url)
                return url;
            const txid = row.txid?.trim();
            if (txid)
                return txid;
        }
    }
    if (typeof op.tx_id === 'string' && op.tx_id.trim())
        return op.tx_id.trim();
    if (Array.isArray(op.tx_id)) {
        const txid = op.tx_id.find((v) => typeof v === 'string' && v.trim())?.trim();
        if (txid)
            return txid;
    }
    return undefined;
}
async function pollProcessingWithdrawal(withdrawalId) {
    const ref = getDb().collection('withdrawals').doc(withdrawalId);
    const snap = await ref.get();
    if (!snap.exists)
        return;
    const data = snap.data();
    if (data.status === 'completed' || data.status === 'failed')
        return;
    if (!data.payoutItemId)
        return;
    const remote = await (0, paykassa_1.getPaykassaPayoutStatus)(data.payoutItemId);
    await syncWithdrawalPayoutStatus(withdrawalId, remote);
}
//# sourceMappingURL=withdrawalPayouts.js.map