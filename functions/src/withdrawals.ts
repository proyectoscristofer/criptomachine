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
  WITHDRAW_NEW_ACCOUNT_LOCK_MS,
  WITHDRAW_NEW_ACCOUNT_LOCK_DAYS,
  WITHDRAW_MAX_PER_WINDOW,
  WITHDRAW_WINDOW_DAYS,
  WITHDRAW_WINDOW_MS,
  MAX_DAILY_WITHDRAW_MCM,
  WITHDRAW_DAILY_WINDOW_MS,
  WITHDRAW_DAILY_LIMIT_MESSAGE,
  calcWithdrawFee,
  calcWithdrawNet,
  countsTowardWithdrawLimit,
  getWithdrawLockStatus,
  getWithdrawRateLimitStatus,
  resolveWithdrawEligibility,
} from './config/withdrawConfig';
import {
  PAYKASSA_WITHDRAWAL_SECRETS,
  isPayoutAutomationConfigured,
  pollProcessingWithdrawal,
  refundFailedWithdrawal,
  executeWithdrawalPayout,
  processDeferredWithdrawalsBatch,
} from './withdrawalPayouts';
import { getVpcEgressOptions } from './config/vpcEgress';
import { TELEGRAM_PAYOUT_NOTIFY_SECRETS } from './telegramNotifications';
import {
  hashWithdrawPin,
  normalizeWithdrawPin,
  verifyWithdrawPin,
} from './withdrawPin';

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
  /** Retiro diferido por liquidez insuficiente en PayKassa */
  liquidityDeferred?: boolean;
  payoutRetryAt?: number;
  payoutRetryCount?: number;
  payoutDeferredReason?: string;
  liquidityNotifySent?: boolean;
  /** Pausado por operador: el jugador sigue viendo "en proceso" pero no se reintenta el pago */
  payoutSystemPaused?: boolean;
  payoutSystemPausedAt?: number;
  payoutSystemPausedBy?: string;
  payoutSystemPauseReason?: string;
  /** Pausado a nivel de cuenta: el jugador sigue viendo "en proceso" pero no se paga */
  payoutUserPaused?: boolean;
  payoutUserPausedAt?: number;
  createdAt: number;
  updatedAt: number;
}

interface RequestWithdrawalData {
  amountMcm?: number;
  pin?: string;
}

interface SetupWithdrawPinData {
  pin?: string;
}

interface SetWithdrawalPayoutData {
  network?: string;
  address?: string;
}

/** Sincroniza la pausa de retiros a nivel de usuario en todos los retiros abiertos sin envío a PayKassa. */
export async function syncUserWithdrawalsPayoutPause(uid: string, paused: boolean): Promise<number> {
  const snap = await getDb()
    .collection('withdrawals')
    .where('uid', '==', uid)
    .where('status', 'in', ['pending', 'processing'])
    .get();

  const now = Date.now();
  let updated = 0;

  for (const doc of snap.docs) {
    const data = doc.data() as WithdrawalDoc;
    if (data.payoutItemId) continue;

    if (paused) {
      if (data.payoutUserPaused === true) continue;
      await doc.ref.update({
        payoutUserPaused: true,
        payoutUserPausedAt: now,
        updatedAt: now,
      });
      updated++;
      continue;
    }

    if (data.payoutUserPaused !== true) continue;

    const patch: Record<string, unknown> = {
      payoutUserPaused: admin.firestore.FieldValue.delete(),
      payoutUserPausedAt: admin.firestore.FieldValue.delete(),
      updatedAt: now,
    };
    if (
      data.liquidityDeferred === true &&
      data.payoutSystemPaused !== true &&
      !data.payoutItemId
    ) {
      patch.payoutRetryAt = now;
    }
    await doc.ref.update(patch);
    updated++;
  }

  return updated;
}

async function initiateAutomatedPayout(
  withdrawalId: string,
  withdrawal: WithdrawalDoc
): Promise<void> {
  const ref = getDb().collection('withdrawals').doc(withdrawalId);

  try {
    const result = await executeWithdrawalPayout(withdrawalId, withdrawal);
    if (result === 'deferred') return;
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Payout submission failed';
    logger.error('Automated payout failed', { withdrawalId, message });
    await refundFailedWithdrawal(ref, message);
    const requestIpHint = /request ip/i.test(message)
      ? ' Configura la IP estática de salida en PayKassa (Request IP) — ver docs/PAYKASSA_SETUP.md.'
      : '';
    throw new HttpsError(
      'unavailable',
      `No se pudo enviar el retiro automático. Tu saldo ha sido reembolsado.${requestIpHint}`
    );
  }
}

export async function processDueWithdrawalsForUser(uid: string): Promise<number> {
  const snap = await getDb()
    .collection('withdrawals')
    .where('uid', '==', uid)
    .where('status', 'in', ['pending', 'processing'])
    .limit(20)
    .get();

  let updated = 0;
  const now = Date.now();
  for (const doc of snap.docs) {
    const data = doc.data() as WithdrawalDoc;
    if (data.payoutSystemPaused === true || data.payoutUserPaused === true) continue;
    if (data.liquidityDeferred && !data.payoutItemId && (data.payoutRetryAt ?? 0) <= now) {
      try {
        await executeWithdrawalPayout(doc.id, data);
        updated++;
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Payout submission failed';
        logger.error('executeWithdrawalPayout failed (user sync)', { id: doc.id, message });
        await refundFailedWithdrawal(doc.ref, message);
      }
      continue;
    }
    if (!data.payoutItemId) continue;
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
    .where('status', 'in', ['pending', 'processing'])
    .limit(50)
    .get();

  let updated = 0;
  for (const doc of snap.docs) {
    const data = doc.data() as WithdrawalDoc;
    if (data.payoutUserPaused === true) continue;
    if (!data.payoutItemId) continue;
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
    const pin = normalizeWithdrawPin(data?.pin);

    if (!pin) {
      throw new HttpsError(
        'invalid-argument',
        'Introduce tu PIN de retiro de 6 dígitos.'
      );
    }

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
        createdAt?: number;
        withdrawalsBlocked?: boolean;
        withdrawalsPayoutPaused?: boolean;
        withdrawBypassNewAccountLock?: boolean;
        withdrawalAddress?: string;
        withdrawalNetwork?: string;
        withdrawPinHash?: string;
      };

      const pinUpdates: { withdrawPinHash?: string; withdrawPinSetAt?: number } = {};
      if (!user.withdrawPinHash) {
        pinUpdates.withdrawPinHash = hashWithdrawPin(pin);
        pinUpdates.withdrawPinSetAt = now;
      } else if (!verifyWithdrawPin(pin, user.withdrawPinHash)) {
        throw new HttpsError('failed-precondition', 'PIN de retiro incorrecto.');
      }

      const withdrawEligibility = resolveWithdrawEligibility(user, now);
      if (!withdrawEligibility.allowed) {
        if (withdrawEligibility.reason === 'withdrawals_blocked') {
          throw new HttpsError(
            'failed-precondition',
            'Los retiros están bloqueados para esta cuenta.'
          );
        }
        throw new HttpsError(
          'failed-precondition',
          `Las cuentas nuevas pueden retirar tras ${WITHDRAW_NEW_ACCOUNT_LOCK_DAYS} días. Te faltan ${withdrawEligibility.lock.daysRemaining} día(s).`
        );
      }

      if (user.balance < amountMcm) {
        throw new HttpsError('failed-precondition', 'Saldo insuficiente para este retiro.');
      }

      const windowStart = now - WITHDRAW_WINDOW_MS;
      const recentWithdrawalsSnap = await tx.get(
        getDb()
          .collection('withdrawals')
          .where('uid', '==', uid)
          .where('requestedAt', '>=', windowStart)
      );
      const recentWithdrawals = recentWithdrawalsSnap.docs.map((doc) => {
        const row = doc.data() as Pick<WithdrawalDoc, 'requestedAt' | 'status' | 'amountMcm'>;
        return {
          requestedAt: row.requestedAt,
          status: row.status,
          amountMcm: row.amountMcm,
        };
      });
      const rateLimit = getWithdrawRateLimitStatus(recentWithdrawals, now);
      if (!rateLimit.allowed) {
        const nextDate = rateLimit.nextAvailableAt
          ? new Date(rateLimit.nextAvailableAt).toISOString().slice(0, 10)
          : '';
        throw new HttpsError(
          'failed-precondition',
          `Límite de retiros alcanzado (${WITHDRAW_MAX_PER_WINDOW} cada ${WITHDRAW_WINDOW_DAYS} días). Próximo disponible: ${nextDate}.`
        );
      }

      const dayStart = now - WITHDRAW_DAILY_WINDOW_MS;
      const dailyTotal = recentWithdrawals.reduce((sum, entry) => {
        if (entry.requestedAt < dayStart || !countsTowardWithdrawLimit(entry.status)) {
          return sum;
        }
        return round2(sum + entry.amountMcm);
      }, 0);
      if (round2(dailyTotal + amountMcm) > MAX_DAILY_WITHDRAW_MCM) {
        throw new HttpsError('failed-precondition', WITHDRAW_DAILY_LIMIT_MESSAGE);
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

    const delayNote =
      WITHDRAW_PROCESSING_MS > 0
        ? ` Envío automático en ~${WITHDRAW_PROCESSING_MS / (60 * 60 * 1000)} h.`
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
        status: 'processing' as const,
      },
    };
  },
  { secrets: [...TELEGRAM_PAYOUT_NOTIFY_SECRETS], vpcEgress: true }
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
  { secrets: [...TELEGRAM_PAYOUT_NOTIFY_SECRETS], vpcEgress: true }
);

export const setupWithdrawPin = userOnCall(async (data: SetupWithdrawPinData, auth) => {
  const pin = normalizeWithdrawPin(data?.pin);
  if (!pin) {
    throw new HttpsError('invalid-argument', 'El PIN debe tener 6 dígitos numéricos.');
  }

  const uid = auth.uid;
  const userRef = getDb().collection('users').doc(uid);
  const userSnap = await userRef.get();
  if (!userSnap.exists) {
    throw new HttpsError('not-found', 'Usuario no encontrado');
  }

  const user = userSnap.data() as { withdrawPinHash?: string };
  if (user.withdrawPinHash) {
    throw new HttpsError('failed-precondition', 'Ya tienes un PIN de retiro configurado.');
  }

  const now = Date.now();
  await userRef.update({
    withdrawPinHash: hashWithdrawPin(pin),
    withdrawPinSetAt: now,
    updatedAt: now,
  });

  return {
    success: true,
    message: 'PIN de retiro creado.',
    data: { hasWithdrawPin: true },
  };
});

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

export const getWithdrawalConfig = economyOnCall(
  'getWithdrawalConfig',
  async (_data, auth) => {
  const userSnap = await getDb().collection('users').doc(auth.uid).get();
  const userData = userSnap.exists
    ? (userSnap.data() as {
        createdAt?: number;
        withdrawalsBlocked?: boolean;
        withdrawBypassNewAccountLock?: boolean;
        withdrawPinHash?: string;
      })
    : undefined;
  const withdrawEligibility = resolveWithdrawEligibility(
    {
      createdAt: userData?.createdAt,
      withdrawalsBlocked: userData?.withdrawalsBlocked,
      withdrawBypassNewAccountLock: userData?.withdrawBypassNewAccountLock,
    }
  );

  const windowStart = Date.now() - WITHDRAW_WINDOW_MS;
  const recentSnap = await getDb()
    .collection('withdrawals')
    .where('uid', '==', auth.uid)
    .where('requestedAt', '>=', windowStart)
    .get();
  const rateLimit = getWithdrawRateLimitStatus(
    recentSnap.docs.map((doc) => {
      const row = doc.data() as Pick<WithdrawalDoc, 'requestedAt' | 'status'>;
      return { requestedAt: row.requestedAt, status: row.status };
    })
  );

  return {
    success: true,
    message: 'OK',
    data: {
      minWithdrawMcm: MIN_WITHDRAW_MCM,
      feeRate: WITHDRAW_FEE_RATE,
      processingMs: WITHDRAW_PROCESSING_MS,
      maxWithdrawMcm: MAX_WITHDRAW_MCM,
      automated: isPayoutAutomationConfigured(),
      newAccountLockMs: WITHDRAW_NEW_ACCOUNT_LOCK_MS,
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
  },
  { secrets: [...PAYKASSA_WITHDRAWAL_SECRETS] }
);

/** Sincroniza estado de retiros en proceso con PayKassa */
export const processPendingWithdrawals = onSchedule(
  {
    schedule: 'every 5 minutes',
    region: 'us-central1',
    secrets: [...TELEGRAM_PAYOUT_NOTIFY_SECRETS],
    ...getVpcEgressOptions(),
  },
  async () => {
    const polled = await processProcessingWithdrawalsBatch();
    const retried = await processDeferredWithdrawalsBatch();
    if (polled > 0 || retried > 0) {
      logger.info('processPendingWithdrawals', { polled, retried });
    }
  }
);
