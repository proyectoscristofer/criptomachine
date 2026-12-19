import * as admin from 'firebase-admin';
import { logger } from 'firebase-functions/v2';
import type { WithdrawalNetworkId } from './config/withdrawalPayout';
import {
  PAYOUT_FAILED_STATUSES,
  WITHDRAWAL_NETWORK_PAYOUT,
  WITHDRAWAL_NETWORK_CURRENCY,
  isPaykassaWithdrawalFinished,
  type PaykassaWithdrawalSnapshot,
} from './config/withdrawPayoutConfig';
import {
  PAYKASSA_SECRETS,
  convertUsdToPaykassaCrypto,
  createPaykassaPayout,
  getPaykassaAutomationDiagnostics,
  getPaykassaPayoutStatus,
  getPaykassaPayoutTxUrl,
  type PaykassaPayoutResult,
} from './paykassa';
import { round2 } from './security';
import type { WithdrawalDoc } from './withdrawals';
import { WITHDRAW_PAYOUT_RETRY_MS } from './config/withdrawConfig';
import { canPayoutWithdrawal } from './custodyBalance';
import {
  fireTelegramNotify,
  notifyWithdrawalCompleted,
  notifyWithdrawalLiquidityDeferred,
} from './telegramNotifications';
import { createUserNotification } from './userNotifications';

/** Firebase/GCP egress path — secrets de PayKassa (SCI + API). */
export const PAYKASSA_WITHDRAWAL_SECRETS = [...PAYKASSA_SECRETS] as const;

function getDb() {
  return admin.firestore();
}

export function isPayoutAutomationConfigured(): boolean {
  return getPaykassaAutomationDiagnostics().configured;
}

export type PayoutAutomationDiagnostics = ReturnType<typeof getPaykassaAutomationDiagnostics>;

export function getPayoutAutomationDiagnostics(): PayoutAutomationDiagnostics {
  return getPaykassaAutomationDiagnostics();
}

const INSUFFICIENT_LIQUIDITY_RE =
  /insufficient|not enough|low balance|balance too low|exceeds balance|insufficient funds|fondos insuficientes|saldo insuficiente/i;

export function isInsufficientLiquidityError(message: string): boolean {
  return INSUFFICIENT_LIQUIDITY_RE.test(message);
}

export type PayoutAttemptResult = 'submitted' | 'deferred';

export async function deferWithdrawalForLiquidity(
  withdrawalRef: admin.firestore.DocumentReference,
  withdrawalId: string,
  withdrawal: WithdrawalDoc,
  reason: string
): Promise<void> {
  const now = Date.now();
  const retryAt = now + WITHDRAW_PAYOUT_RETRY_MS;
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
    fireTelegramNotify(
      () =>
        notifyWithdrawalLiquidityDeferred(withdrawalId, withdrawal, {
          retryAt,
          reason,
        }),
      'liquidityDeferred'
    );
  }

  logger.info('Withdrawal deferred for pool liquidity', {
    withdrawalId,
    retryAt,
    retryCount,
  });
}

export async function executeWithdrawalPayout(
  withdrawalId: string,
  withdrawal: WithdrawalDoc
): Promise<PayoutAttemptResult> {
  if (withdrawal.payoutSystemPaused === true) {
    logger.info('Withdrawal payout skipped: paused by operator', { withdrawalId });
    return 'deferred';
  }
  if (withdrawal.payoutUserPaused === true) {
    logger.info('Withdrawal payout skipped: user account paused by operator', { withdrawalId });
    return 'deferred';
  }

  const ref = getDb().collection('withdrawals').doc(withdrawalId);
  const network = withdrawal.payoutNetwork;

  if (network) {
    const canPay = await canPayoutWithdrawal(withdrawal.netMcm, network);
    if (!canPay) {
      await deferWithdrawalForLiquidity(
        ref,
        withdrawalId,
        withdrawal,
        'Liquidez insuficiente en el pool de custodia'
      );
      return 'deferred';
    }
  }

  try {
    const created = await submitWithdrawalToPaykassa(withdrawalId, withdrawal);
    const txUrl = getPaykassaPayoutTxUrl(created);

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
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Payout submission failed';
    if (isInsufficientLiquidityError(message)) {
      await deferWithdrawalForLiquidity(ref, withdrawalId, withdrawal, message);
      return 'deferred';
    }
    throw err;
  }
}

export async function processDeferredWithdrawalsBatch(): Promise<number> {
  const now = Date.now();
  const snap = await getDb()
    .collection('withdrawals')
    .where('liquidityDeferred', '==', true)
    .limit(50)
    .get();

  let updated = 0;
  for (const doc of snap.docs) {
    const data = doc.data() as WithdrawalDoc;
    if (data.status !== 'pending' && data.status !== 'processing') continue;
    if (data.payoutItemId) continue;
    if (data.payoutSystemPaused === true || data.payoutUserPaused === true) continue;
    if ((data.payoutRetryAt ?? 0) > now) continue;

    try {
      await executeWithdrawalPayout(doc.id, data);
      updated++;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Payout submission failed';
      logger.error('Deferred withdrawal payout failed', { id: doc.id, message });
      await refundFailedWithdrawal(doc.ref, message);
    }
  }
  return updated;
}

export async function submitWithdrawalToPaykassa(
  withdrawalId: string,
  withdrawal: WithdrawalDoc
): Promise<PaykassaPayoutResult> {
  const network = withdrawal.payoutNetwork;
  const address = withdrawal.payoutAddress?.trim();
  if (!network || !address) {
    throw new Error('Missing payout address');
  }

  const systemId = WITHDRAWAL_NETWORK_PAYOUT[network as WithdrawalNetworkId];
  const currency = WITHDRAWAL_NETWORK_CURRENCY[network as WithdrawalNetworkId];
  if (!systemId || !currency) {
    throw new Error(`Unsupported payout network: ${network}`);
  }

  const amountCrypto = await convertUsdToPaykassaCrypto(systemId, currency, withdrawal.netMcm);
  return createPaykassaPayout({
    systemId,
    currency,
    address,
    amountCrypto,
  });
}

export async function markWithdrawalCompleted(
  withdrawalRef: admin.firestore.DocumentReference,
  data: WithdrawalDoc,
  opts?: { txHash?: string; payoutStatus?: string }
): Promise<boolean> {
  const now = Date.now();
  return getDb().runTransaction(async (tx) => {
    const snap = await tx.get(withdrawalRef);
    if (!snap.exists) return false;
    const current = snap.data() as WithdrawalDoc;
    if (current.status === 'completed' || current.status === 'failed') return false;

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
      await createUserNotification({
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

export async function refundFailedWithdrawal(
  withdrawalRef: admin.firestore.DocumentReference,
  reason: string,
  payoutStatus?: string
): Promise<boolean> {
  const now = Date.now();
  return getDb().runTransaction(async (tx) => {
    const snap = await tx.get(withdrawalRef);
    if (!snap.exists) return false;
    const data = snap.data() as WithdrawalDoc;
    if (data.status === 'completed' || data.status === 'failed') return false;

    const userRef = getDb().collection('users').doc(data.uid);
    const userSnap = await tx.get(userRef);
    if (userSnap.exists) {
      const balance = (userSnap.data() as { balance: number }).balance ?? 0;
      tx.update(userRef, {
        balance: round2(balance + data.amountMcm),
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
      await createUserNotification({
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

export async function syncWithdrawalPayoutStatus(
  withdrawalId: string,
  remote: PaykassaWithdrawalSnapshot
): Promise<'completed' | 'failed' | 'unchanged'> {
  const ref = getDb().collection('withdrawals').doc(withdrawalId);
  const snap = await ref.get();
  if (!snap.exists) return 'unchanged';

  const data = snap.data() as WithdrawalDoc;
  const remoteStatus = remote.status;
  const status = remoteStatus.toLowerCase();

  if (isPaykassaWithdrawalFinished(remote)) {
    const txHash = getPaykassaSnapshotTxUrl(remote);
    const ok = await markWithdrawalCompleted(ref, data, {
      txHash,
      payoutStatus: remoteStatus,
    });
    if (ok) {
      fireTelegramNotify(
        () =>
          notifyWithdrawalCompleted(withdrawalId, {
            ...data,
            payoutTxHash: txHash ?? data.payoutTxHash,
            payoutStatus: remoteStatus,
          }),
        'withdrawal'
      );
    }
    return ok ? 'completed' : 'unchanged';
  }

  if (PAYOUT_FAILED_STATUSES.has(status) || PAYOUT_FAILED_STATUSES.has(remoteStatus)) {
    const ok = await refundFailedWithdrawal(
      ref,
      `Payout ${remoteStatus}`,
      remoteStatus
    );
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

function getPaykassaSnapshotTxUrl(op: PaykassaWithdrawalSnapshot): string | undefined {
  const direct = op.tx_url?.trim();
  if (direct) return direct;
  if (Array.isArray(op.tx)) {
    for (const row of op.tx) {
      const url = row.tx_url?.trim() || row.url?.trim();
      if (url) return url;
      const txid = row.txid?.trim();
      if (txid) return txid;
    }
  }
  if (typeof op.tx_id === 'string' && op.tx_id.trim()) return op.tx_id.trim();
  if (Array.isArray(op.tx_id)) {
    const txid = op.tx_id.find((v) => typeof v === 'string' && v.trim())?.trim();
    if (txid) return txid;
  }
  return undefined;
}

export async function pollProcessingWithdrawal(withdrawalId: string): Promise<void> {
  const ref = getDb().collection('withdrawals').doc(withdrawalId);
  const snap = await ref.get();
  if (!snap.exists) return;

  const data = snap.data() as WithdrawalDoc;
  if (data.status === 'completed' || data.status === 'failed') return;
  if (!data.payoutItemId) return;

  const remote = await getPaykassaPayoutStatus(data.payoutItemId);
  await syncWithdrawalPayoutStatus(withdrawalId, remote);
}
