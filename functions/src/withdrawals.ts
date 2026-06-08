import * as admin from 'firebase-admin';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { logger } from 'firebase-functions/v2';
import { economyOnCall, userOnCall, HttpsError } from './callable';
import {
  isWithdrawalNetworkId,
  validateWithdrawalAddress,
  type WithdrawalNetworkId,
} from './config/withdrawalPayout';
import { round2 } from './security';
import {
  MAX_WITHDRAW_MCM,
  MIN_WITHDRAW_MCM,
  WITHDRAW_FEE_RATE,
  WITHDRAW_PROCESSING_MS,
  calcWithdrawFee,
  calcWithdrawNet,
} from './config/withdrawConfig';
import {
  isPayoutAutomationConfigured,
  pollProcessingWithdrawal,
  refundFailedWithdrawal,
  submitWithdrawalToNowPayments,
} from './withdrawalPayouts';

/** Incluye payout tras: firebase functions:secrets:set NOWPAYMENTS_EMAIL|PASSWORD|PAYOUT_2FA_SECRET */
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

export type WithdrawalStatus = 'pending' | 'processing' | 'completed' | 'failed';

export interface WithdrawalDoc {
  uid: string;
  amountMcm: number;
  feeMcm: number;
  netMcm: number;
  feeRate: number;
  status: WithdrawalStatus;
  balanceAfter: number;
  requestedAt: number;
  processAt: number;
  completedAt?: number;
  refundedAt?: number;
  payoutNetwork?: WithdrawalNetworkId;
  payoutAddress?: string;
  payoutBatchId?: string;
  payoutItemId?: string;
  payoutStatus?: string;
  payoutTxHash?: string;
  failureReason?: string;
  createdAt: number;
  updatedAt: number;
}

interface RequestWithdrawalData {
  amountMcm?: number;
}

interface SetWithdrawalPayoutData {
  network?: string;
  address?: string;
}

async function initiateAutomatedPayout(
  withdrawalId: string,
  withdrawal: WithdrawalDoc
): Promise<void> {
  const ref = getDb().collection('withdrawals').doc(withdrawalId);

  try {
    const payout = await submitWithdrawalToNowPayments(
      withdrawalId,
      withdrawal,
      withdrawal.processAt
    );

    await ref.update({
      status: 'processing',
      payoutBatchId: payout.batchId,
      payoutItemId: payout.payoutItemId,
      payoutStatus: payout.payoutStatus,
      updatedAt: Date.now(),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Payout submission failed';
    logger.error('Automated payout failed', { withdrawalId, message });
    await refundFailedWithdrawal(ref, message);
    throw new HttpsError(
      'unavailable',
      'No se pudo enviar el retiro automático. Tu saldo ha sido reembolsado. Inténtalo más tarde.'
    );
  }
}

export async function processDueWithdrawalsForUser(uid: string): Promise<number> {
  const snap = await getDb()
    .collection('withdrawals')
    .where('uid', '==', uid)
    .where('status', '==', 'processing')
    .limit(20)
    .get();

  let updated = 0;
  for (const doc of snap.docs) {
    try {
      await pollProcessingWithdrawal(doc.id);
      updated++;
    } catch (err) {
      logger.error('pollProcessingWithdrawal failed', { id: doc.id, err });
    }
  }
  return updated;
}

async function processProcessingWithdrawalsBatch(): Promise<number> {
  const snap = await getDb()
    .collection('withdrawals')
    .where('status', '==', 'processing')
    .limit(50)
    .get();

  let updated = 0;
  for (const doc of snap.docs) {
    try {
      await pollProcessingWithdrawal(doc.id);
      updated++;
    } catch (err) {
      logger.error('processProcessingWithdrawalsBatch item failed', { id: doc.id, err });
    }
  }
  return updated;
}

export const requestWithdrawal = economyOnCall(
  'requestWithdrawal',
  async (data: RequestWithdrawalData, auth) => {
    if (!isPayoutAutomationConfigured()) {
      throw new HttpsError(
        'failed-precondition',
        'Retiros automáticos no configurados en el servidor. Contacta con soporte.'
      );
    }

    const uid = auth.uid;
    const amountMcm = round2(Number(data?.amountMcm));

    if (!Number.isFinite(amountMcm) || amountMcm < MIN_WITHDRAW_MCM) {
      throw new HttpsError(
        'invalid-argument',
        `El retiro mínimo es ${MIN_WITHDRAW_MCM} MCM ($${MIN_WITHDRAW_MCM} USD).`
      );
    }
    if (amountMcm > MAX_WITHDRAW_MCM) {
      throw new HttpsError(
        'invalid-argument',
        `El retiro máximo es ${MAX_WITHDRAW_MCM.toLocaleString()} MCM.`
      );
    }

    const feeMcm = calcWithdrawFee(amountMcm);
    const netMcm = calcWithdrawNet(amountMcm);
    if (netMcm <= 0) {
      throw new HttpsError('invalid-argument', 'Monto neto inválido tras comisión.');
    }

    const now = Date.now();
    const processAt = now + WITHDRAW_PROCESSING_MS;

    const result = await getDb().runTransaction(async (tx) => {
      const userRef = getDb().collection('users').doc(uid);
      const userSnap = await tx.get(userRef);
      if (!userSnap.exists) {
        throw new HttpsError('not-found', 'Usuario no encontrado');
      }

      const user = userSnap.data() as {
        balance: number;
        withdrawalAddress?: string;
        withdrawalNetwork?: string;
      };
      if (user.balance < amountMcm) {
        throw new HttpsError('failed-precondition', 'Saldo insuficiente para este retiro.');
      }

      const payoutNetwork = user.withdrawalNetwork;
      const payoutAddress = user.withdrawalAddress?.trim();
      if (
        !payoutNetwork ||
        !payoutAddress ||
        !isWithdrawalNetworkId(payoutNetwork) ||
        !validateWithdrawalAddress(payoutNetwork, payoutAddress)
      ) {
        throw new HttpsError(
          'failed-precondition',
          'Configura una dirección de retiro válida en tu cuenta antes de retirar.'
        );
      }

      const newBalance = round2(user.balance - amountMcm);
      const withdrawalRef = getDb().collection('withdrawals').doc();
      const withdrawal: WithdrawalDoc = {
        uid,
        amountMcm,
        feeMcm,
        netMcm,
        feeRate: WITHDRAW_FEE_RATE,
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

    const hours = WITHDRAW_PROCESSING_MS / (60 * 60 * 1000);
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
        status: 'processing' as const,
      },
    };
  },
  { secrets: [...NOWPAYMENTS_WITHDRAWAL_SECRETS] }
);

export const syncWithdrawals = economyOnCall(
  'syncWithdrawals',
  async (_data, auth) => {
    const updated = await processDueWithdrawalsForUser(auth.uid);
    return {
      success: true,
      message:
        updated > 0
          ? `Estado de ${updated} retiro(s) actualizado.`
          : 'No hay retiros en proceso para sincronizar.',
      data: { completed: updated },
    };
  },
  { secrets: [...NOWPAYMENTS_WITHDRAWAL_SECRETS] }
);

export const setWithdrawalPayout = userOnCall(async (data: SetWithdrawalPayoutData, auth) => {
  const uid = auth.uid;
  const network = String(data?.network ?? '').trim();
  const address = String(data?.address ?? '').trim();

  if (!isWithdrawalNetworkId(network)) {
    throw new HttpsError('invalid-argument', 'Red de retiro no válida.');
  }
  if (!validateWithdrawalAddress(network, address)) {
    throw new HttpsError('invalid-argument', 'Dirección de retiro no válida para la red seleccionada.');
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

export const getWithdrawalConfig = economyOnCall('getWithdrawalConfig', async () => ({
  success: true,
  message: 'OK',
  data: {
    minWithdrawMcm: MIN_WITHDRAW_MCM,
    feeRate: WITHDRAW_FEE_RATE,
    processingMs: WITHDRAW_PROCESSING_MS,
    maxWithdrawMcm: MAX_WITHDRAW_MCM,
    automated: isPayoutAutomationConfigured(),
  },
}));

/** Sincroniza estado de retiros en proceso con NOWPayments */
export const processPendingWithdrawals = onSchedule(
  {
    schedule: 'every 5 minutes',
    region: 'us-central1',
    secrets: [...NOWPAYMENTS_WITHDRAWAL_SECRETS],
  },
  async () => {
    const n = await processProcessingWithdrawalsBatch();
    if (n > 0) {
      logger.info('processPendingWithdrawals polled', { count: n });
    }
  }
);
