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
  createNowPayment,
  getNowPaymentStatus,
  getNowPaymentsMinAmountUsd,
  getNowPaymentsModeLabel,
  getWebhookUrl,
  isNowPaymentsSandbox,
  validateUsdMeetsCryptoMinimum,
  verifyNowPaymentsSignature,
} from './nowpayments';

/** Secrets bound to all NOWPayments functions */
const NOWPAYMENTS_SECRETS = [
  'NOWPAYMENTS_API_KEY',
  'NOWPAYMENTS_IPN_SECRET',
  'NOWPAYMENTS_SANDBOX',
] as const;

function getDb() {
  return admin.firestore();
}

export type CryptoDepositStatus =
  | 'waiting'
  | 'confirming'
  | 'confirmed'
  | 'sending'
  | 'partially_paid'
  | 'finished'
  | 'failed'
  | 'refunded'
  | 'expired';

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
  sandbox?: boolean;
  expiresAt: number;
  createdAt: number;
  updatedAt: number;
}

interface UserDoc {
  balance: number;
  hasRecharged?: boolean;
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

async function resolveMinDepositUsd(asset: CryptoDepositAsset): Promise<number> {
  const cfg = CRYPTO_PAY_CURRENCIES[asset];
  try {
    const providerMin = await getNowPaymentsMinAmountUsd(cfg.payCurrency, {
      isFixedRate: cfg.isFixedRate,
      isFeePaidByUser: cfg.isFeePaidByUser,
    });
    return effectiveDepositMinUsd(providerMin);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    logger.warn('resolveMinDepositUsd fallback', { asset, payCurrency: cfg.payCurrency, msg });
    return effectiveDepositMinUsd(PROVIDER_MIN_DEPOSIT_FALLBACK_USD);
  }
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

export const createCryptoDeposit = economyOnCall(
  'createCryptoDeposit',
  async (data: CreateDepositRequest, auth) => {
    const uid = auth.uid;
    const asset = data?.asset;
    const amountUsd = Number(data?.amountUsd);

    if (!asset || !(asset in CRYPTO_PAY_CURRENCIES)) {
      throw new HttpsError('invalid-argument', 'Activo inválido. Usa TRX, USDT TRC20, USDT BSC o BTC.');
    }
    if (!Number.isFinite(amountUsd) || amountUsd > MAX_DEPOSIT_USD) {
      throw new HttpsError(
        'invalid-argument',
        `El monto debe estar entre $${MIN_DEPOSIT_USD} y $${MAX_DEPOSIT_USD} USD.`
      );
    }

    const cfg = CRYPTO_PAY_CURRENCIES[asset];
    const minDepositUsd = await resolveMinDepositUsd(asset);

    const cryptoCheck = await validateUsdMeetsCryptoMinimum(
      amountUsd,
      cfg.payCurrency,
      { isFixedRate: cfg.isFixedRate, isFeePaidByUser: cfg.isFeePaidByUser }
    );
    if (!cryptoCheck.ok) {
      const label = cfg.label;
      if (cryptoCheck.payCrypto > 0 && cryptoCheck.minCrypto > 0) {
        throw new HttpsError(
          'invalid-argument',
          `El monto $${amountUsd} USD equivale a ${cryptoCheck.payCrypto.toFixed(2)} ${cfg.payCurrency.toUpperCase()}, por debajo del mínimo (${cryptoCheck.minCrypto.toFixed(2)}). Usa al menos $${cryptoCheck.minUsd} USD.`
        );
      }
      throw new HttpsError(
        'invalid-argument',
        `El monto mínimo para ${label} es $${cryptoCheck.minUsd} USD (límite del procesador de pagos).`
      );
    }

    const active = await countActiveDeposits(uid);
    if (active >= MAX_ACTIVE_CRYPTO_DEPOSITS) {
      throw new HttpsError(
        'resource-exhausted',
        'Ya tienes un depósito pendiente. Complétalo o espera a que expire antes de crear otro.'
      );
    }

    const orderId = `mcm-${uid.slice(0, 8)}-${Date.now()}`;
    const amountMcm = Math.round(amountUsd * MCM_PER_USD * 100) / 100;
    const now = Date.now();

    let payment;
    try {
      payment = await createNowPayment({
        price_amount: amountUsd,
        price_currency: 'usd',
        pay_currency: cfg.payCurrency,
        ipn_callback_url: getWebhookUrl(),
        order_id: orderId,
        order_description: `Meta Crypto Machine deposit ${amountMcm} MCM`,
        is_fixed_rate: cfg.isFixedRate,
        is_fee_paid_by_user: cfg.isFeePaidByUser,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error del proveedor de pagos';
      logger.error('createNowPayment failed', {
        uid,
        msg,
        amountUsd,
        asset,
        mode: getNowPaymentsModeLabel(),
        sandboxEnv: process.env.NOWPAYMENTS_SANDBOX?.slice(0, 20),
      });
      if (/amountto is too small|crypto amount [\d.]+ is less than minimal/i.test(msg)) {
        const freshMin = await resolveMinDepositUsd(asset);
        throw new HttpsError(
          'invalid-argument',
          `El monto es demasiado bajo para ${cfg.label}. Mínimo actual: $${freshMin} USD.`
        );
      }
      throw new HttpsError('unavailable', msg);
    }

    const depositRef = getDb().collection('crypto_deposits').doc();
    const deposit: CryptoDepositDoc = {
      uid,
      orderId,
      asset,
      payCurrency: cfg.payCurrency,
      network: cfg.network,
      amountUsd,
      amountMcm,
      payAmount: Number(payment.pay_amount),
      payAddress: payment.pay_address,
      paymentId: String(payment.payment_id),
      paymentStatus: (payment.payment_status || 'waiting') as CryptoDepositStatus,
      credited: false,
      sandbox: isNowPaymentsSandbox(),
      expiresAt: now + DEPOSIT_EXPIRY_MS,
      createdAt: now,
      updatedAt: now,
      ...(payment.invoice_url ? { invoiceUrl: payment.invoice_url } : {}),
    };

    try {
      await depositRef.set(deposit);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'No se pudo guardar el depósito';
      logger.error('deposit write failed', { uid, msg });
      throw new HttpsError('internal', msg);
    }

    return {
      success: true,
      message: 'Depósito creado',
      data: {
        depositId: depositRef.id,
        sandbox: isNowPaymentsSandbox(),
        ...deposit,
      },
    };
  },
  { secrets: [...NOWPAYMENTS_SECRETS] }
);

export const getCryptoPaymentConfig = legacyOnCall(
  async (_data, _auth) => {
    const minPerAsset = await resolveAllMinDepositsUsd();
    const minDepositUsd = Math.max(...Object.values(minPerAsset));
    return {
      success: true,
      data: {
        mode: getNowPaymentsModeLabel(),
        sandbox: isNowPaymentsSandbox(),
        minDepositUsd,
        minPerAsset,
        maxDepositUsd: MAX_DEPOSIT_USD,
      },
    };
  },
  { secrets: [...NOWPAYMENTS_SECRETS] }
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
  }
}

export const nowPaymentsWebhook = onRequest(
  {
    cors: false,
    invoker: 'public',
    region: 'us-central1',
    secrets: [...NOWPAYMENTS_SECRETS],
  },
  async (req, res) => {
    if (req.method !== 'POST') {
      res.status(405).send('Method not allowed');
      return;
    }

    const body = req.body as Record<string, unknown>;
    const sig = req.get('x-nowpayments-sig');

    if (!verifyNowPaymentsSignature(body, sig)) {
      logger.warn('IPN signature invalid');
      res.status(401).send('Invalid signature');
      return;
    }

    const paymentId = body.payment_id;
    const paymentStatus = String(body.payment_status ?? '');
    const orderId = body.order_id ? String(body.order_id) : undefined;

    if (!paymentId) {
      res.status(400).send('Missing payment_id');
      return;
    }

    try {
      await applyPaymentUpdate(String(paymentId), paymentStatus, orderId);
      res.status(200).send('OK');
    } catch (err) {
      logger.error('IPN handler error', err);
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

    const remote = await getNowPaymentStatus(deposit.paymentId);
    await applyPaymentUpdate(deposit.paymentId, remote.payment_status, deposit.orderId);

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
  { secrets: [...NOWPAYMENTS_SECRETS] }
);
