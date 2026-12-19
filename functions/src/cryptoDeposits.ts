import * as admin from 'firebase-admin';
import { onRequest } from 'firebase-functions/v2/https';
import { logger } from 'firebase-functions/v2';
import { economyOnCall, HttpsError, legacyOnCall } from './callable';
import {
  CRYPTO_PAY_CURRENCIES,
  CREDIT_PAYMENT_STATUSES,
  DEPOSIT_EXPIRY_MS,
  FAILED_PAYMENT_STATUSES,
  effectiveDepositMinUsd,
  MAX_ACTIVE_CRYPTO_DEPOSITS,
  MAX_DEPOSIT_USD,
  MIN_DEPOSIT_USD,
  MCM_PER_USD,
  PROVIDER_MIN_DEPOSIT_FALLBACK_USD,
  type CryptoDepositAsset,
} from './config/depositConfig';
import {
  PAYKASSA_SECRETS,
  createPaykassaDeposit,
  confirmPaykassaOrder,
  confirmPaykassaTransaction,
  getPaykassaTxIds,
  isPaykassaConfigured,
} from './paykassa';
import { fireTelegramNotify, notifyDepositCredited, TELEGRAM_NOTIFY_SECRETS } from './telegramNotifications';
import { queueUserNotification } from './userNotifications';

function getDb() {
  return admin.firestore();
}

export type CryptoDepositStatus = string;

export interface CryptoDepositDoc {
  uid: string;
  orderId: string;
  asset: CryptoDepositAsset;
  payCurrency: string;
  network: string;
  amountUsd: number;
  amountMcm: number;
  payAmount: number;
  payAddress: string;
  paymentId: string;
  paymentStatus: CryptoDepositStatus;
  credited: boolean;
  creditedAt?: number;
  invoiceUrl?: string;
  provider?: 'paykassa';
  expiresAt: number;
  createdAt: number;
  updatedAt: number;
  cancelledAt?: number;
  replacedByDepositId?: string;
  replacesDepositId?: string;
}

interface UserDoc {
  balance: number;
  hasRecharged?: boolean;
  totalDepositedMcm?: number;
  referrerId?: string;
  coupons?: number;
}

interface CreateDepositRequest {
  asset?: CryptoDepositAsset;
  amountUsd?: number;
}

interface SyncDepositRequest {
  depositId?: string;
}

interface RegenerateDepositRequest {
  depositId?: string;
  asset?: CryptoDepositAsset;
  amountUsd?: number;
}

function mapDepositProviderError(err: unknown): HttpsError {
  if (err instanceof HttpsError) return err;
  const msg = err instanceof Error ? err.message : 'No se pudo contactar al proveedor de pagos';
  if (/too small|minimum amount/i.test(msg)) {
    return new HttpsError('invalid-argument', msg);
  }
  if (/no está activada en PayKassa|Unsupported currency|not configured/i.test(msg)) {
    return new HttpsError('failed-precondition', msg);
  }
  if (/Invalid IP address|IP no está autorizada/i.test(msg)) {
    return new HttpsError(
      'unavailable',
      'Depósitos temporalmente no disponibles: IP del servidor no autorizada en PayKassa. Contacta soporte.'
    );
  }
  return new HttpsError('unavailable', msg);
}

async function resolveMinDepositUsd(asset: CryptoDepositAsset): Promise<number> {
  // PayKassa no expone mínimos por moneda vía API; usamos el mínimo configurado.
  void asset;
  return effectiveDepositMinUsd(PROVIDER_MIN_DEPOSIT_FALLBACK_USD);
}

async function resolveAllMinDepositsUsd(): Promise<Record<CryptoDepositAsset, number>> {
  const assets = Object.keys(CRYPTO_PAY_CURRENCIES) as CryptoDepositAsset[];
  const entries = await Promise.all(
    assets.map(async (asset) => [asset, await resolveMinDepositUsd(asset)] as const)
  );
  return Object.fromEntries(entries) as Record<CryptoDepositAsset, number>;
}

async function countActiveDeposits(uid: string): Promise<number> {
  const snap = await getDb()
    .collection('crypto_deposits')
    .where('uid', '==', uid)
    .where('credited', '==', false)
    .get();

  const now = Date.now();
  return snap.docs.filter((d) => {
    const data = d.data() as CryptoDepositDoc;
    if (FAILED_PAYMENT_STATUSES.has(data.paymentStatus)) return false;
    if (data.expiresAt <= now) return false;
    return true;
  }).length;
}

async function validateDepositAmount(
  asset: CryptoDepositAsset,
  amountUsd: number
): Promise<void> {
  if (!Number.isFinite(amountUsd) || amountUsd > MAX_DEPOSIT_USD) {
    throw new HttpsError(
      'invalid-argument',
      `El monto debe estar entre $${MIN_DEPOSIT_USD} y $${MAX_DEPOSIT_USD} USD.`
    );
  }

  const cfg = CRYPTO_PAY_CURRENCIES[asset];
  if (!isPaykassaConfigured()) {
    throw new HttpsError('failed-precondition', 'Depósitos no configurados en el servidor.');
  }
  const minDepositUsd = await resolveMinDepositUsd(asset);
  if (amountUsd < minDepositUsd) {
    throw new HttpsError(
      'invalid-argument',
      `El monto mínimo para ${cfg.label} es $${minDepositUsd} USD.`
    );
  }
}

async function createDepositRecord(
  uid: string,
  asset: CryptoDepositAsset,
  amountUsd: number,
  options?: { replacesDepositId?: string }
): Promise<{ depositId: string; deposit: CryptoDepositDoc }> {
  const cfg = CRYPTO_PAY_CURRENCIES[asset];
  const orderId = `mcm-${uid.slice(0, 8)}-${Date.now()}`;
  const amountMcm = Math.round(amountUsd * MCM_PER_USD * 100) / 100;
  const now = Date.now();

  let payment;
  try {
    payment = await createPaykassaDeposit({
      systemId: cfg.systemId,
      currency: cfg.currency,
      orderId,
      amountUsd,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Error del proveedor de pagos';
    logger.error('createPaykassaDeposit failed', { uid, msg, amountUsd, asset });
    if (/too small|minimum amount/i.test(msg)) {
      const freshMin = await resolveMinDepositUsd(asset);
      throw new HttpsError(
        'invalid-argument',
        `El monto es demasiado bajo para ${cfg.label}. Mínimo actual: $${freshMin} USD.`
      );
    }
    throw mapDepositProviderError(err);
  }

  if (!payment.wallet?.trim()) {
    logger.error('createPaykassaDeposit missing wallet', { uid, orderId, asset });
    throw new HttpsError('unavailable', 'El proveedor no devolvió dirección de pago. Inténtalo de nuevo.');
  }

  const depositRef = getDb().collection('crypto_deposits').doc();
  const deposit: CryptoDepositDoc = {
    uid,
    orderId,
    asset,
    payCurrency: cfg.currency,
    network: cfg.network,
    amountUsd,
    amountMcm,
    payAmount: Number(payment.amount ?? 0),
    payAddress: payment.wallet.trim(),
    paymentId: payment.invoice,
    paymentStatus: 'new',
    credited: false,
    provider: 'paykassa',
    expiresAt: now + DEPOSIT_EXPIRY_MS,
    createdAt: now,
    updatedAt: now,
    ...(payment.url ? { invoiceUrl: payment.url } : {}),
    ...(options?.replacesDepositId ? { replacesDepositId: options.replacesDepositId } : {}),
  };

  try {
    await depositRef.set(deposit);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'No se pudo guardar el depósito';
    logger.error('deposit write failed', { uid, msg, orderId });
    throw new HttpsError('internal', msg);
  }
  return { depositId: depositRef.id, deposit };
}

async function assertDepositReplaceable(
  depositRef: admin.firestore.DocumentReference,
  deposit: CryptoDepositDoc
): Promise<void> {
  if (deposit.credited) {
    throw new HttpsError('failed-precondition', 'El depósito ya fue acreditado.');
  }

  // PayKassa: si el invoice ya tiene txids, el pago fue recibido (no cancelable).
  let hasTx = false;
  try {
    const txMap = await getPaykassaTxIds([deposit.paymentId]);
    const txids = txMap?.[deposit.paymentId];
    hasTx = Array.isArray(txids) && txids.length > 0;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    logger.warn('assertDepositReplaceable: getPaykassaTxIds failed', {
      paymentId: deposit.paymentId,
      msg,
    });
  }

  if (hasTx) {
    throw new HttpsError(
      'failed-precondition',
      'No se puede regenerar: el pago anterior está en proceso o ya fue recibido.'
    );
  }

  if (FAILED_PAYMENT_STATUSES.has(deposit.paymentStatus) && deposit.paymentStatus !== 'new') {
    throw new HttpsError('failed-precondition', 'Este depósito ya no está activo.');
  }
}

export const createCryptoDeposit = economyOnCall(
  'createCryptoDeposit',
  async (data: CreateDepositRequest, auth) => {
    const uid = auth.uid;
    const asset = data?.asset;
    const amountUsd = Number(data?.amountUsd);

    if (!asset || !(asset in CRYPTO_PAY_CURRENCIES)) {
      throw new HttpsError('invalid-argument', 'Activo inválido. Usa USDT BSC o BTC.');
    }

    try {
      await validateDepositAmount(asset, amountUsd);
    } catch (err: unknown) {
      throw mapDepositProviderError(err);
    }

    const active = await countActiveDeposits(uid);
    if (active >= MAX_ACTIVE_CRYPTO_DEPOSITS) {
      throw new HttpsError(
        'resource-exhausted',
        'Ya tienes un depósito pendiente. Complétalo o regenera el pago desde el banco.'
      );
    }

    const created = await createDepositRecord(uid, asset, amountUsd);

    return {
      success: true,
      message: 'Depósito creado',
      data: {
        depositId: created.depositId,
        provider: 'paykassa',
        ...created.deposit,
      },
    };
  },
  { secrets: [...PAYKASSA_SECRETS], vpcEgress: true }
);

export const regenerateCryptoDeposit = economyOnCall(
  'regenerateCryptoDeposit',
  async (data: RegenerateDepositRequest, auth) => {
    const uid = auth.uid;
    const depositId = String(data?.depositId ?? '').trim();
    if (!depositId) {
      throw new HttpsError('invalid-argument', 'depositId requerido');
    }

    const oldRef = getDb().collection('crypto_deposits').doc(depositId);
    const oldSnap = await oldRef.get();
    if (!oldSnap.exists) {
      throw new HttpsError('not-found', 'Depósito no encontrado');
    }

    const oldDeposit = oldSnap.data() as CryptoDepositDoc;
    if (oldDeposit.uid !== uid) {
      throw new HttpsError('permission-denied', 'No es tu depósito');
    }

    await assertDepositReplaceable(oldRef, oldDeposit);

    const nextAsset = (data?.asset ?? oldDeposit.asset) as CryptoDepositAsset;
    const nextAmountUsd =
      data?.amountUsd !== undefined ? Number(data.amountUsd) : oldDeposit.amountUsd;

    if (!nextAsset || !(nextAsset in CRYPTO_PAY_CURRENCIES)) {
      throw new HttpsError('invalid-argument', 'Activo inválido. Usa USDT BSC o BTC.');
    }

    await validateDepositAmount(nextAsset, nextAmountUsd);

    const created = await createDepositRecord(uid, nextAsset, nextAmountUsd, {
      replacesDepositId: depositId,
    });

    const now = Date.now();
    const batch = getDb().batch();
    batch.update(oldRef, {
      paymentStatus: 'cancelled',
      cancelledAt: now,
      replacedByDepositId: created.depositId,
      updatedAt: now,
    });
    await batch.commit();

    return {
      success: true,
      message: 'Pago regenerado',
      data: {
        depositId: created.depositId,
        cancelledDepositId: depositId,
        provider: 'paykassa',
        ...created.deposit,
      },
    };
  },
  { secrets: [...PAYKASSA_SECRETS], vpcEgress: true }
);

export const getCryptoPaymentConfig = legacyOnCall(
  async (_data, _auth) => {
    try {
      const assets = Object.keys(CRYPTO_PAY_CURRENCIES) as CryptoDepositAsset[];
      const enabledAssets = assets.filter((a) => isPaykassaConfigured());
      const minPerAsset = await resolveAllMinDepositsUsd();
      const minDepositUsd = Math.max(...Object.values(minPerAsset));
      return {
        success: true,
        data: {
          provider: 'paykassa',
          enabledAssets,
          minDepositUsd,
          minPerAsset,
          maxDepositUsd: MAX_DEPOSIT_USD,
        },
      };
    } catch (err: unknown) {
      throw mapDepositProviderError(err);
    }
  },
  { secrets: [...PAYKASSA_SECRETS], vpcEgress: true }
);

async function creditDepositIfEligible(
  depositRef: admin.firestore.DocumentReference,
  deposit: CryptoDepositDoc,
  paymentStatus: string
): Promise<boolean> {
  if (deposit.credited) return false;
  if (!CREDIT_PAYMENT_STATUSES.has(paymentStatus)) return false;

  return getDb().runTransaction(async (tx) => {
    const fresh = await tx.get(depositRef);
    if (!fresh.exists) return false;

    const data = fresh.data() as CryptoDepositDoc;
    if (data.credited) return false;
    if (!CREDIT_PAYMENT_STATUSES.has(paymentStatus)) return false;

    const userRef = getDb().collection('users').doc(data.uid);
    const userSnap = await tx.get(userRef);
    if (!userSnap.exists) {
      logger.error('creditDeposit: user missing', { uid: data.uid });
      return false;
    }

    const user = userSnap.data() as UserDoc;
    const newBalance = (user.balance ?? 0) + data.amountMcm;
    const userUpdates: Record<string, unknown> = {
      balance: newBalance,
      totalDepositedMcm: Math.round(((user.totalDepositedMcm ?? 0) + data.amountMcm) * 100) / 100,
      updatedAt: Date.now(),
    };

    if (!user.hasRecharged) {
      userUpdates.hasRecharged = true;
      const referrerId = user.referrerId;
      if (referrerId && referrerId !== data.uid) {
        const referrerRef = getDb().collection('users').doc(referrerId);
        const referrerSnap = await tx.get(referrerRef);
        if (referrerSnap.exists) {
          const referrer = referrerSnap.data() as UserDoc;
          tx.update(referrerRef, {
            coupons: (referrer.coupons ?? 0) + 2,
            updatedAt: Date.now(),
          });
        }
      }
    }

    tx.update(userRef, userUpdates);
    tx.update(depositRef, {
      credited: true,
      creditedAt: Date.now(),
      paymentStatus,
      updatedAt: Date.now(),
    });

    const ledgerRef = getDb().collection('economy_ledger').doc();
    tx.set(ledgerRef, {
      uid: data.uid,
      action: 'cryptoDepositCredited',
      type: 'crypto_deposit',
      amount: data.amountMcm,
      balanceAfter: newBalance,
      depositId: depositRef.id,
      paymentId: data.paymentId,
      asset: data.asset,
      ts: Date.now(),
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    queueUserNotification(tx, {
      uid: data.uid,
      type: 'deposit_credited',
      params: {
        amount: data.amountMcm,
        asset: data.asset ?? '',
        balanceAfter: newBalance,
      },
    });

    return true;
  });
}

async function applyPaymentUpdate(
  paymentId: string,
  paymentStatus: string,
  orderId?: string
): Promise<void> {
  let snap = await getDb()
    .collection('crypto_deposits')
    .where('paymentId', '==', String(paymentId))
    .limit(1)
    .get();

  if (snap.empty && orderId) {
    snap = await getDb()
      .collection('crypto_deposits')
      .where('orderId', '==', orderId)
      .limit(1)
      .get();
  }

  if (snap.empty) {
    logger.warn('IPN: deposit not found', { paymentId, orderId });
    return;
  }

  const doc = snap.docs[0];
  const deposit = doc.data() as CryptoDepositDoc;

  await doc.ref.update({
    paymentStatus,
    updatedAt: Date.now(),
  });

  const credited = await creditDepositIfEligible(doc.ref, deposit, paymentStatus);
  if (credited) {
    logger.info('Deposit credited', {
      depositId: doc.id,
      uid: deposit.uid,
      mcm: deposit.amountMcm,
    });
    fireTelegramNotify(
      () =>
        notifyDepositCredited({
          depositId: doc.id,
          uid: deposit.uid,
          amountMcm: deposit.amountMcm,
          amountUsd: deposit.amountUsd,
          asset: deposit.asset,
        }),
      'deposit'
    );
  }
}

export const paykassaPaymentWebhook = onRequest(
  {
    cors: false,
    invoker: 'public',
    region: 'us-central1',
    secrets: [...TELEGRAM_NOTIFY_SECRETS],
  },
  async (req, res) => {
    if (req.method !== 'POST') {
      res.status(405).send('Method not allowed');
      return;
    }

    const body = req.body as Record<string, unknown>;
    const privateHash = String(body.private_hash ?? '').trim();
    const ipnType = String(body.type ?? '').trim();

    if (!privateHash) {
      logger.warn('PayKassa payment webhook missing private_hash');
      res.status(400).send('Missing private_hash');
      return;
    }

    try {
      let orderId = '';
      let paymentId = '';
      let paymentStatus = 'no';

      if (ipnType === 'sci_confirm_order') {
        // Confirmación de orden (factura creada/pagada)
        const order = await confirmPaykassaOrder(privateHash);
        orderId = String(order.order_id ?? '');
        paymentId = String(order.transaction ?? '');
        paymentStatus = 'yes';
      } else {
        // Confirmación de transacción (pago en blockchain)
        const tx = await confirmPaykassaTransaction(privateHash);
        orderId = String(tx.order_id ?? '');
        paymentId = String(tx.transaction ?? '');
        paymentStatus = String(tx.status ?? 'no');
      }

      if (paymentId || orderId) {
        await applyPaymentUpdate(paymentId, paymentStatus, orderId || undefined);
      } else {
        logger.warn('PayKassa IPN: no identifiers', { ipnType, status: paymentStatus });
      }

      // PayKassa espera "<order_id>|success" para no reintentar el IPN.
      res.status(200).send(`${orderId}|success`);
    } catch (err) {
      logger.error('PayKassa payment webhook error', err);
      res.status(500).send('Error');
    }
  }
);

export const syncCryptoDeposit = economyOnCall(
  'syncCryptoDeposit',
  async (data: SyncDepositRequest, auth) => {
    const uid = auth.uid;
    const depositId = String(data?.depositId ?? '');

    if (!depositId) {
      throw new HttpsError('invalid-argument', 'depositId requerido');
    }

    const ref = getDb().collection('crypto_deposits').doc(depositId);
    const snap = await ref.get();
    if (!snap.exists) {
      throw new HttpsError('not-found', 'Depósito no encontrado');
    }

    const deposit = snap.data() as CryptoDepositDoc;
    if (deposit.uid !== uid) {
      throw new HttpsError('permission-denied', 'No es tu depósito');
    }

    if (deposit.credited) {
      return {
        success: true,
        message: 'Ya acreditado',
        data: { credited: true, paymentStatus: deposit.paymentStatus },
      };
    }

    // PayKassa: si el invoice ya tiene txids, el pago fue recibido.
    let paymentStatus = deposit.paymentStatus;
    try {
      const txMap = await getPaykassaTxIds([deposit.paymentId]);
      const txids = txMap?.[deposit.paymentId];
      if (Array.isArray(txids) && txids.length > 0) {
        paymentStatus = 'yes';
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      logger.warn('syncCryptoDeposit: getPaykassaTxIds failed', {
        paymentId: deposit.paymentId,
        msg,
      });
    }

    await applyPaymentUpdate(deposit.paymentId, paymentStatus, deposit.orderId);

    const updated = (await ref.get()).data() as CryptoDepositDoc;
    return {
      success: true,
      message: updated.credited ? 'MCM acreditados' : 'Pago pendiente',
      data: {
        credited: updated.credited,
        paymentStatus: updated.paymentStatus,
      },
    };
  },
  { secrets: [...TELEGRAM_NOTIFY_SECRETS], vpcEgress: true }
);
