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
exports.syncCryptoDeposit = exports.paykassaPaymentWebhook = exports.getCryptoPaymentConfig = exports.regenerateCryptoDeposit = exports.createCryptoDeposit = void 0;
const admin = __importStar(require("firebase-admin"));
const https_1 = require("firebase-functions/v2/https");
const v2_1 = require("firebase-functions/v2");
const callable_1 = require("./callable");
const depositConfig_1 = require("./config/depositConfig");
const paykassa_1 = require("./paykassa");
const telegramNotifications_1 = require("./telegramNotifications");
const userNotifications_1 = require("./userNotifications");
function getDb() {
    return admin.firestore();
}
function mapDepositProviderError(err) {
    if (err instanceof callable_1.HttpsError)
        return err;
    const msg = err instanceof Error ? err.message : 'No se pudo contactar al proveedor de pagos';
    if (/too small|minimum amount/i.test(msg)) {
        return new callable_1.HttpsError('invalid-argument', msg);
    }
    if (/no está activada en PayKassa|Unsupported currency|not configured/i.test(msg)) {
        return new callable_1.HttpsError('failed-precondition', msg);
    }
    if (/Invalid IP address|IP no está autorizada/i.test(msg)) {
        return new callable_1.HttpsError('unavailable', 'Depósitos temporalmente no disponibles: IP del servidor no autorizada en PayKassa. Contacta soporte.');
    }
    return new callable_1.HttpsError('unavailable', msg);
}
async function resolveMinDepositUsd(asset) {
    // PayKassa no expone mínimos por moneda vía API; usamos el mínimo configurado.
    void asset;
    return (0, depositConfig_1.effectiveDepositMinUsd)(depositConfig_1.PROVIDER_MIN_DEPOSIT_FALLBACK_USD);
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
async function validateDepositAmount(asset, amountUsd) {
    if (!Number.isFinite(amountUsd) || amountUsd > depositConfig_1.MAX_DEPOSIT_USD) {
        throw new callable_1.HttpsError('invalid-argument', `El monto debe estar entre $${depositConfig_1.MIN_DEPOSIT_USD} y $${depositConfig_1.MAX_DEPOSIT_USD} USD.`);
    }
    const cfg = depositConfig_1.CRYPTO_PAY_CURRENCIES[asset];
    if (!(0, paykassa_1.isPaykassaConfigured)()) {
        throw new callable_1.HttpsError('failed-precondition', 'Depósitos no configurados en el servidor.');
    }
    const minDepositUsd = await resolveMinDepositUsd(asset);
    if (amountUsd < minDepositUsd) {
        throw new callable_1.HttpsError('invalid-argument', `El monto mínimo para ${cfg.label} es $${minDepositUsd} USD.`);
    }
}
async function createDepositRecord(uid, asset, amountUsd, options) {
    const cfg = depositConfig_1.CRYPTO_PAY_CURRENCIES[asset];
    const orderId = `mcm-${uid.slice(0, 8)}-${Date.now()}`;
    const amountMcm = Math.round(amountUsd * depositConfig_1.MCM_PER_USD * 100) / 100;
    const now = Date.now();
    let payment;
    try {
        payment = await (0, paykassa_1.createPaykassaDeposit)({
            systemId: cfg.systemId,
            currency: cfg.currency,
            orderId,
            amountUsd,
        });
    }
    catch (err) {
        const msg = err instanceof Error ? err.message : 'Error del proveedor de pagos';
        v2_1.logger.error('createPaykassaDeposit failed', { uid, msg, amountUsd, asset });
        if (/too small|minimum amount/i.test(msg)) {
            const freshMin = await resolveMinDepositUsd(asset);
            throw new callable_1.HttpsError('invalid-argument', `El monto es demasiado bajo para ${cfg.label}. Mínimo actual: $${freshMin} USD.`);
        }
        throw mapDepositProviderError(err);
    }
    if (!payment.wallet?.trim()) {
        v2_1.logger.error('createPaykassaDeposit missing wallet', { uid, orderId, asset });
        throw new callable_1.HttpsError('unavailable', 'El proveedor no devolvió dirección de pago. Inténtalo de nuevo.');
    }
    const depositRef = getDb().collection('crypto_deposits').doc();
    const deposit = {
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
        expiresAt: now + depositConfig_1.DEPOSIT_EXPIRY_MS,
        createdAt: now,
        updatedAt: now,
        ...(payment.url ? { invoiceUrl: payment.url } : {}),
        ...(options?.replacesDepositId ? { replacesDepositId: options.replacesDepositId } : {}),
    };
    try {
        await depositRef.set(deposit);
    }
    catch (err) {
        const msg = err instanceof Error ? err.message : 'No se pudo guardar el depósito';
        v2_1.logger.error('deposit write failed', { uid, msg, orderId });
        throw new callable_1.HttpsError('internal', msg);
    }
    return { depositId: depositRef.id, deposit };
}
async function assertDepositReplaceable(depositRef, deposit) {
    if (deposit.credited) {
        throw new callable_1.HttpsError('failed-precondition', 'El depósito ya fue acreditado.');
    }
    // PayKassa: si el invoice ya tiene txids, el pago fue recibido (no cancelable).
    let hasTx = false;
    try {
        const txMap = await (0, paykassa_1.getPaykassaTxIds)([deposit.paymentId]);
        const txids = txMap?.[deposit.paymentId];
        hasTx = Array.isArray(txids) && txids.length > 0;
    }
    catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        v2_1.logger.warn('assertDepositReplaceable: getPaykassaTxIds failed', {
            paymentId: deposit.paymentId,
            msg,
        });
    }
    if (hasTx) {
        throw new callable_1.HttpsError('failed-precondition', 'No se puede regenerar: el pago anterior está en proceso o ya fue recibido.');
    }
    if (depositConfig_1.FAILED_PAYMENT_STATUSES.has(deposit.paymentStatus) && deposit.paymentStatus !== 'new') {
        throw new callable_1.HttpsError('failed-precondition', 'Este depósito ya no está activo.');
    }
}
exports.createCryptoDeposit = (0, callable_1.economyOnCall)('createCryptoDeposit', async (data, auth) => {
    const uid = auth.uid;
    const asset = data?.asset;
    const amountUsd = Number(data?.amountUsd);
    if (!asset || !(asset in depositConfig_1.CRYPTO_PAY_CURRENCIES)) {
        throw new callable_1.HttpsError('invalid-argument', 'Activo inválido. Usa USDT BSC o BTC.');
    }
    try {
        await validateDepositAmount(asset, amountUsd);
    }
    catch (err) {
        throw mapDepositProviderError(err);
    }
    const active = await countActiveDeposits(uid);
    if (active >= depositConfig_1.MAX_ACTIVE_CRYPTO_DEPOSITS) {
        throw new callable_1.HttpsError('resource-exhausted', 'Ya tienes un depósito pendiente. Complétalo o regenera el pago desde el banco.');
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
}, { secrets: [...paykassa_1.PAYKASSA_SECRETS], vpcEgress: true });
exports.regenerateCryptoDeposit = (0, callable_1.economyOnCall)('regenerateCryptoDeposit', async (data, auth) => {
    const uid = auth.uid;
    const depositId = String(data?.depositId ?? '').trim();
    if (!depositId) {
        throw new callable_1.HttpsError('invalid-argument', 'depositId requerido');
    }
    const oldRef = getDb().collection('crypto_deposits').doc(depositId);
    const oldSnap = await oldRef.get();
    if (!oldSnap.exists) {
        throw new callable_1.HttpsError('not-found', 'Depósito no encontrado');
    }
    const oldDeposit = oldSnap.data();
    if (oldDeposit.uid !== uid) {
        throw new callable_1.HttpsError('permission-denied', 'No es tu depósito');
    }
    await assertDepositReplaceable(oldRef, oldDeposit);
    const nextAsset = (data?.asset ?? oldDeposit.asset);
    const nextAmountUsd = data?.amountUsd !== undefined ? Number(data.amountUsd) : oldDeposit.amountUsd;
    if (!nextAsset || !(nextAsset in depositConfig_1.CRYPTO_PAY_CURRENCIES)) {
        throw new callable_1.HttpsError('invalid-argument', 'Activo inválido. Usa USDT BSC o BTC.');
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
}, { secrets: [...paykassa_1.PAYKASSA_SECRETS], vpcEgress: true });
exports.getCryptoPaymentConfig = (0, callable_1.legacyOnCall)(async (_data, _auth) => {
    try {
        const assets = Object.keys(depositConfig_1.CRYPTO_PAY_CURRENCIES);
        const enabledAssets = assets.filter((a) => (0, paykassa_1.isPaykassaConfigured)());
        const minPerAsset = await resolveAllMinDepositsUsd();
        const minDepositUsd = Math.max(...Object.values(minPerAsset));
        return {
            success: true,
            data: {
                provider: 'paykassa',
                enabledAssets,
                minDepositUsd,
                minPerAsset,
                maxDepositUsd: depositConfig_1.MAX_DEPOSIT_USD,
            },
        };
    }
    catch (err) {
        throw mapDepositProviderError(err);
    }
}, { secrets: [...paykassa_1.PAYKASSA_SECRETS], vpcEgress: true });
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
        (0, userNotifications_1.queueUserNotification)(tx, {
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
        (0, telegramNotifications_1.fireTelegramNotify)(() => (0, telegramNotifications_1.notifyDepositCredited)({
            depositId: doc.id,
            uid: deposit.uid,
            amountMcm: deposit.amountMcm,
            amountUsd: deposit.amountUsd,
            asset: deposit.asset,
        }), 'deposit');
    }
}
exports.paykassaPaymentWebhook = (0, https_1.onRequest)({
    cors: false,
    invoker: 'public',
    region: 'us-central1',
    secrets: [...telegramNotifications_1.TELEGRAM_NOTIFY_SECRETS],
}, async (req, res) => {
    if (req.method !== 'POST') {
        res.status(405).send('Method not allowed');
        return;
    }
    const body = req.body;
    const privateHash = String(body.private_hash ?? '').trim();
    const ipnType = String(body.type ?? '').trim();
    if (!privateHash) {
        v2_1.logger.warn('PayKassa payment webhook missing private_hash');
        res.status(400).send('Missing private_hash');
        return;
    }
    try {
        let orderId = '';
        let paymentId = '';
        let paymentStatus = 'no';
        if (ipnType === 'sci_confirm_order') {
            // Confirmación de orden (factura creada/pagada)
            const order = await (0, paykassa_1.confirmPaykassaOrder)(privateHash);
            orderId = String(order.order_id ?? '');
            paymentId = String(order.transaction ?? '');
            paymentStatus = 'yes';
        }
        else {
            // Confirmación de transacción (pago en blockchain)
            const tx = await (0, paykassa_1.confirmPaykassaTransaction)(privateHash);
            orderId = String(tx.order_id ?? '');
            paymentId = String(tx.transaction ?? '');
            paymentStatus = String(tx.status ?? 'no');
        }
        if (paymentId || orderId) {
            await applyPaymentUpdate(paymentId, paymentStatus, orderId || undefined);
        }
        else {
            v2_1.logger.warn('PayKassa IPN: no identifiers', { ipnType, status: paymentStatus });
        }
        // PayKassa espera "<order_id>|success" para no reintentar el IPN.
        res.status(200).send(`${orderId}|success`);
    }
    catch (err) {
        v2_1.logger.error('PayKassa payment webhook error', err);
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
    // PayKassa: si el invoice ya tiene txids, el pago fue recibido.
    let paymentStatus = deposit.paymentStatus;
    try {
        const txMap = await (0, paykassa_1.getPaykassaTxIds)([deposit.paymentId]);
        const txids = txMap?.[deposit.paymentId];
        if (Array.isArray(txids) && txids.length > 0) {
            paymentStatus = 'yes';
        }
    }
    catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        v2_1.logger.warn('syncCryptoDeposit: getPaykassaTxIds failed', {
            paymentId: deposit.paymentId,
            msg,
        });
    }
    await applyPaymentUpdate(deposit.paymentId, paymentStatus, deposit.orderId);
    const updated = (await ref.get()).data();
    return {
        success: true,
        message: updated.credited ? 'MCM acreditados' : 'Pago pendiente',
        data: {
            credited: updated.credited,
            paymentStatus: updated.paymentStatus,
        },
    };
}, { secrets: [...telegramNotifications_1.TELEGRAM_NOTIFY_SECRETS], vpcEgress: true });
//# sourceMappingURL=cryptoDeposits.js.map