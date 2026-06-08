import * as admin from 'firebase-admin';
import { onRequest } from 'firebase-functions/v2/https';
import { logger } from 'firebase-functions/v2';
import { generateSync } from 'otplib';
import type { WithdrawalNetworkId } from './config/withdrawalPayout';
import {
  PAYOUT_FAILED_STATUSES,
  PAYOUT_FINISHED_STATUSES,
  WITHDRAWAL_NETWORK_CURRENCY,
} from './config/withdrawPayoutConfig';
import {
  authenticateNowPayments,
  createNowPayout,
  getNowPaymentsPayout2faSecret,
  getPayoutWebhookUrl,
  verifyNowPaymentsSignature,
  verifyNowPayout,
  getNowPayoutStatus,
} from './nowpayments';
import { round2 } from './security';
import type { WithdrawalDoc } from './withdrawals';

const NOWPAYMENTS_WITHDRAWAL_SECRETS = [
  'NOWPAYMENTS_API_KEY',
  'NOWPAYMENTS_IPN_SECRET',
  'NOWPAYMENTS_SANDBOX',
  'NOWPAYMENTS_EMAIL',
  'NOWPAYMENTS_PASSWORD',
  'NOWPAYMENTS_PAYOUT_2FA_SECRET',
] as const;

function getDb() {
  return admin.firestore();
}

function payout2faCode(): string {
  const secret = getNowPaymentsPayout2faSecret();
  if (!secret) {
    throw new Error('NOWPAYMENTS_PAYOUT_2FA_SECRET not configured');
  }
  return generateSync({ secret });
}

export function isPayoutAutomationConfigured(): boolean {
  return Boolean(
    process.env.NOWPAYMENTS_API_KEY?.trim() &&
      process.env.NOWPAYMENTS_EMAIL?.trim() &&
      process.env.NOWPAYMENTS_PASSWORD?.trim() &&
      process.env.NOWPAYMENTS_PAYOUT_2FA_SECRET?.trim()
  );
}

export async function submitWithdrawalToNowPayments(
  withdrawalId: string,
  withdrawal: WithdrawalDoc,
  executeAtMs: number
): Promise<{ batchId: string; payoutItemId: string; payoutStatus: string }> {
  const network = withdrawal.payoutNetwork;
  const address = withdrawal.payoutAddress?.trim();
  if (!network || !address) {
    throw new Error('Missing payout address');
  }

  const currency = WITHDRAWAL_NETWORK_CURRENCY[network as WithdrawalNetworkId];
  if (!currency) {
    throw new Error(`Unsupported payout network: ${network}`);
  }

  const jwt = await authenticateNowPayments();
  const executeAt = new Date(executeAtMs).toISOString();
  const callbackUrl = getPayoutWebhookUrl();

  const created = await createNowPayout(
    {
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
    },
    jwt
  );

  const item = created.withdrawals[0];
  if (!item?.id) {
    throw new Error('NOWPayments payout missing withdrawal item id');
  }

  const verificationCode = payout2faCode();
  await verifyNowPayout(created.id, verificationCode, jwt);

  return {
    batchId: created.id,
    payoutItemId: item.id,
    payoutStatus: item.status,
  };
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

    return true;
  });
}

export async function syncWithdrawalPayoutStatus(
  withdrawalId: string,
  remoteStatus: string,
  txHash?: string | null
): Promise<'completed' | 'failed' | 'unchanged'> {
  const ref = getDb().collection('withdrawals').doc(withdrawalId);
  const snap = await ref.get();
  if (!snap.exists) return 'unchanged';

  const data = snap.data() as WithdrawalDoc;
  const status = remoteStatus.toUpperCase();

  if (PAYOUT_FINISHED_STATUSES.has(status) || PAYOUT_FINISHED_STATUSES.has(remoteStatus)) {
    const ok = await markWithdrawalCompleted(ref, data, {
      txHash: txHash ?? undefined,
      payoutStatus: remoteStatus,
    });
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

  await ref.update({
    payoutStatus: remoteStatus,
    updatedAt: Date.now(),
  });
  return 'unchanged';
}

export async function pollProcessingWithdrawal(withdrawalId: string): Promise<void> {
  const ref = getDb().collection('withdrawals').doc(withdrawalId);
  const snap = await ref.get();
  if (!snap.exists) return;

  const data = snap.data() as WithdrawalDoc;
  if (data.status !== 'processing' || !data.payoutItemId) return;

  const remote = await getNowPayoutStatus(data.payoutItemId);
  await syncWithdrawalPayoutStatus(withdrawalId, remote.status, remote.hash);
}

async function findWithdrawalIdFromIpn(body: Record<string, unknown>): Promise<string | null> {
  const external = body.unique_external_id;
  if (typeof external === 'string' && external.trim()) return external.trim();

  const payoutItemId = body.id;
  if (typeof payoutItemId === 'string' || typeof payoutItemId === 'number') {
    const snap = await getDb()
      .collection('withdrawals')
      .where('payoutItemId', '==', String(payoutItemId))
      .limit(1)
      .get();
    if (!snap.empty) return snap.docs[0].id;
  }

  return null;
}

export const nowPaymentsPayoutWebhook = onRequest(
  {
    cors: false,
    invoker: 'public',
    region: 'us-central1',
    secrets: [...NOWPAYMENTS_WITHDRAWAL_SECRETS],
  },
  async (req, res) => {
    if (req.method !== 'POST') {
      res.status(405).send('Method not allowed');
      return;
    }

    const body = req.body as Record<string, unknown>;
    const sig = req.get('x-nowpayments-sig');

    if (!verifyNowPaymentsSignature(body, sig)) {
      logger.warn('Payout IPN signature invalid');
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
    } catch (err) {
      logger.error('Payout IPN handler error', { withdrawalId, err });
      res.status(500).send('Error');
    }
  }
);
