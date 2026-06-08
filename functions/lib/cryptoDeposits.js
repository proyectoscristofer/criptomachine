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
exports.syncCryptoDeposit = exports.nowPaymentsWebhook = exports.getCryptoPaymentConfig = exports.createCryptoDeposit = void 0;
const admin = __importStar(require("firebase-admin"));
const https_1 = require("firebase-functions/v2/https");
const v2_1 = require("firebase-functions/v2");
const callable_1 = require("./callable");
const depositConfig_1 = require("./config/depositConfig");
const nowpayments_1 = require("./nowpayments");
/** Secrets bound to all NOWPayments functions */
const NOWPAYMENTS_SECRETS = [
    'NOWPAYMENTS_API_KEY',
    'NOWPAYMENTS_IPN_SECRET',
    'NOWPAYMENTS_SANDBOX',
];
function getDb() {
    return admin.firestore();
}
async function resolveMinDepositUsd(asset) {
    const cfg = depositConfig_1.CRYPTO_PAY_CURRENCIES[asset];
    try {
        const providerMin = await (0, nowpayments_1.getNowPaymentsMinAmountUsd)(cfg.payCurrency, {
            isFixedRate: cfg.isFixedRate,
            isFeePaidByUser: cfg.isFeePaidByUser,
        });
        return (0, depositConfig_1.effectiveDepositMinUsd)(providerMin);
    }
    catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        v2_1.logger.warn('resolveMinDepositUsd fallback', { asset, payCurrency: cfg.payCurrency, msg });
        return (0, depositConfig_1.effectiveDepositMinUsd)(depositConfig_1.PROVIDER_MIN_DEPOSIT_FALLBACK_USD);
    }
}
async function resolveAllMinDepositsUsd() {
    const assets = Object.keys(depositConfig_1.CRYPTO_PAY_CURRENCIES);
    const entries = await Promise.all(assets.map(async (asset) => [asset, await resolveMinDepositUsd(asset)]));
    return Object.fromEntries(entries);
}
async function countActiveDeposits(uid) {
    const snap = await getDb()
        .collection('crypto_deposits')
        .where('uid', '==', uid)
        .where('credited', '==', false)
        .get();
    const now = Date.now();
    return snap.docs.filter((d) => {
        const data = d.data();
        if (depositConfig_1.FAILED_PAYMENT_STATUSES.has(data.paymentStatus))
            return false;
        if (data.expiresAt <= now)
            return false;
        return true;
    }).length;
}
exports.createCryptoDeposit = (0, callable_1.economyOnCall)('createCryptoDeposit', async (data, auth) => {
    const uid = auth.uid;
    const asset = data?.asset;
    const amountUsd = Number(data?.amountUsd);
    if (!asset || !(asset in depositConfig_1.CRYPTO_PAY_CURRENCIES)) {
        throw new callable_1.HttpsError('invalid-argument', 'Activo inválido. Usa TRX, USDT TRC20, USDT BSC o BTC.');
    }
    if (!Number.isFinite(amountUsd) || amountUsd > depositConfig_1.MAX_DEPOSIT_USD) {
        throw new callable_1.HttpsError('invalid-argument', `El monto debe estar entre $${depositConfig_1.MIN_DEPOSIT_USD} y $${depositConfig_1.MAX_DEPOSIT_USD} USD.`);
    }
    const cfg = depositConfig_1.CRYPTO_PAY_CURRENCIES[asset];
    const minDepositUsd = await resolveMinDepositUsd(asset);
    const cryptoCheck = await (0, nowpayments_1.validateUsdMeetsCryptoMinimum)(amountUsd, cfg.payCurrency, { isFixedRate: cfg.isFixedRate, isFeePaidByUser: cfg.isFeePaidByUser });
    if (!cryptoCheck.ok) {
        const label = cfg.label;
        if (cryptoCheck.payCrypto > 0 && cryptoCheck.minCrypto > 0) {
            throw new callable_1.HttpsError('invalid-argument', `El monto $${amountUsd} USD equivale a ${cryptoCheck.payCrypto.toFixed(2)} ${cfg.payCurrency.toUpperCase()}, por debajo del mínimo (${cryptoCheck.minCrypto.toFixed(2)}). Usa al menos $${cryptoCheck.minUsd} USD.`);
        }
        throw new callable_1.HttpsError('invalid-argument', `El monto mínimo para ${label} es $${cryptoCheck.minUsd} USD (límite del procesador de pagos).`);
    }
    const active = await countActiveDeposits(uid);
    if (active >= depositConfig_1.MAX_ACTIVE_CRYPTO_DEPOSITS) {
        throw new callable_1.HttpsError('resource-exhausted', 'Ya tienes un depósito pendiente. Complétalo o espera a que expire antes de crear otro.');
    }
    const orderId = `mcm-${uid.slice(0, 8)}-${Date.now()}`;
    const amountMcm = Math.round(amountUsd * depositConfig_1.MCM_PER_USD * 100) / 100;
    const now = Date.now();
    let payment;
    try {
        payment = await (0, nowpayments_1.createNowPayment)({
            price_amount: amountUsd,
            price_currency: 'usd',
            pay_currency: cfg.payCurrency,
            ipn_callback_url: (0, nowpayments_1.getWebhookUrl)(),
            order_id: orderId,
            order_description: `Meta Crypto Machine deposit ${amountMcm} MCM`,
            is_fixed_rate: cfg.isFixedRate,
            is_fee_paid_by_user: cfg.isFeePaidByUser,
        });
    }
    catch (err) {
        const msg = err instanceof Error ? err.message : 'Error del proveedor de pagos';
        v2_1.logger.error('createNowPayment failed', {
            uid,
            msg,
            amountUsd,
            asset,
            mode: (0, nowpayments_1.getNowPaymentsModeLabel)(),
            sandboxEnv: process.env.NOWPAYMENTS_SANDBOX?.slice(0, 20),
        });
        if (/amountto is too small|crypto amount [\d.]+ is less than minimal/i.test(msg)) {
            const freshMin = await resolveMinDepositUsd(asset);
            throw new callable_1.HttpsError('invalid-argument', `El monto es demasiado bajo para ${cfg.label}. Mínimo actual: $${freshMin} USD.`);
        }
        throw new callable_1.HttpsError('unavailable', msg);
    }
    const depositRef = getDb().collection('crypto_deposits').doc();
    const deposit = {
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
        paymentStatus: (payment.payment_status || 'waiting'),
        credited: false,
        sandbox: (0, nowpayments_1.isNowPaymentsSandbox)(),
        expiresAt: now + depositConfig_1.DEPOSIT_EXPIRY_MS,
        createdAt: now,
        updatedAt: now,
        ...(payment.invoice_url ? { invoiceUrl: payment.invoice_url } : {}),
    };
    try {
        await depositRef.set(deposit);
    }
    catch (err) {
        const msg = err instanceof Error ? err.message : 'No se pudo guardar el depósito';
        v2_1.logger.error('deposit write failed', { uid, msg });
        throw new callable_1.HttpsError('internal', msg);
    }
    return {
        success: true,
        message: 'Depósito creado',
        data: {
            depositId: depositRef.id,
            sandbox: (0, nowpayments_1.isNowPaymentsSandbox)(),
            ...deposit,
        },
    };
}, { secrets: [...NOWPAYMENTS_SECRETS] });
exports.getCryptoPaymentConfig = (0, callable_1.legacyOnCall)(async (_data, _auth) => {
    const minPerAsset = await resolveAllMinDepositsUsd();
    const minDepositUsd = Math.max(...Object.values(minPerAsset));
    return {
        success: true,
        data: {
            mode: (0, nowpayments_1.getNowPaymentsModeLabel)(),
            sandbox: (0, nowpayments_1.isNowPaymentsSandbox)(),
            minDepositUsd,
            minPerAsset,
            maxDepositUsd: depositConfig_1.MAX_DEPOSIT_USD,
        },
    };
}, { secrets: [...NOWPAYMENTS_SECRETS] });
async function creditDepositIfEligible(depositRef, deposit, paymentStatus) {
    if (deposit.credited)
        return false;
    if (!depositConfig_1.CREDIT_PAYMENT_STATUSES.has(paymentStatus))
        return false;
    return getDb().runTransaction(async (tx) => {
        const fresh = await tx.get(depositRef);
        if (!fresh.exists)
            return false;
        const data = fresh.data();
        if (data.credited)
            return false;
        if (!depositConfig_1.CREDIT_PAYMENT_STATUSES.has(paymentStatus))
            return false;
        const userRef = getDb().collection('users').doc(data.uid);
        const userSnap = await tx.get(userRef);
        if (!userSnap.exists) {
            v2_1.logger.error('creditDeposit: user missing', { uid: data.uid });
            return false;
        }
        const user = userSnap.data();
        const newBalance = (user.balance ?? 0) + data.amountMcm;
        const userUpdates = {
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
                    const referrer = referrerSnap.data();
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
async function applyPaymentUpdate(paymentId, paymentStatus, orderId) {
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
        v2_1.logger.warn('IPN: deposit not found', { paymentId, orderId });
        return;
    }
    const doc = snap.docs[0];
    const deposit = doc.data();
    await doc.ref.update({
        paymentStatus,
        updatedAt: Date.now(),
    });
    const credited = await creditDepositIfEligible(doc.ref, deposit, paymentStatus);
    if (credited) {
        v2_1.logger.info('Deposit credited', {
            depositId: doc.id,
            uid: deposit.uid,
            mcm: deposit.amountMcm,
        });
    }
}
exports.nowPaymentsWebhook = (0, https_1.onRequest)({
    cors: false,
    invoker: 'public',
    region: 'us-central1',
    secrets: [...NOWPAYMENTS_SECRETS],
}, async (req, res) => {
    if (req.method !== 'POST') {
        res.status(405).send('Method not allowed');
        return;
    }
    const body = req.body;
    const sig = req.get('x-nowpayments-sig');
    if (!(0, nowpayments_1.verifyNowPaymentsSignature)(body, sig)) {
        v2_1.logger.warn('IPN signature invalid');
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
    }
    catch (err) {
        v2_1.logger.error('IPN handler error', err);
        res.status(500).send('Error');
    }
});
exports.syncCryptoDeposit = (0, callable_1.economyOnCall)('syncCryptoDeposit', async (data, auth) => {
    const uid = auth.uid;
    const depositId = String(data?.depositId ?? '');
    if (!depositId) {
        throw new callable_1.HttpsError('invalid-argument', 'depositId requerido');
    }
    const ref = getDb().collection('crypto_deposits').doc(depositId);
    const snap = await ref.get();
    if (!snap.exists) {
        throw new callable_1.HttpsError('not-found', 'Depósito no encontrado');
    }
    const deposit = snap.data();
    if (deposit.uid !== uid) {
        throw new callable_1.HttpsError('permission-denied', 'No es tu depósito');
    }
    if (deposit.credited) {
        return {
            success: true,
            message: 'Ya acreditado',
            data: { credited: true, paymentStatus: deposit.paymentStatus },
        };
    }
    const remote = await (0, nowpayments_1.getNowPaymentStatus)(deposit.paymentId);
    await applyPaymentUpdate(deposit.paymentId, remote.payment_status, deposit.orderId);
    const updated = (await ref.get()).data();
    return {
        success: true,
        message: updated.credited ? 'MCM acreditados' : 'Pago pendiente',
        data: {
            credited: updated.credited,
            paymentStatus: updated.paymentStatus,
        },
    };
}, { secrets: [...NOWPAYMENTS_SECRETS] });
//# sourceMappingURL=cryptoDeposits.js.map