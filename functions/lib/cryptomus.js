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
exports.CRYPTOMUS_SECRETS = exports.CRYPTOMUS_WEBHOOK_IP = void 0;
exports.signCryptomusBody = signCryptomusBody;
exports.verifyCryptomusWebhook = verifyCryptomusWebhook;
exports.getPaymentWebhookUrl = getPaymentWebhookUrl;
exports.getPayoutWebhookUrl = getPayoutWebhookUrl;
exports.isCryptomusConfigured = isCryptomusConfigured;
exports.getCryptomusAutomationDiagnostics = getCryptomusAutomationDiagnostics;
exports.createCryptomusPayment = createCryptomusPayment;
exports.getCryptomusPaymentInfo = getCryptomusPaymentInfo;
exports.getCryptomusPaymentServices = getCryptomusPaymentServices;
exports.createCryptomusPayout = createCryptomusPayout;
exports.getCryptomusPayoutInfo = getCryptomusPayoutInfo;
exports.getCryptomusWalletBalances = getCryptomusWalletBalances;
exports.parseCryptomusError = parseCryptomusError;
const crypto = __importStar(require("crypto"));
const v2_1 = require("firebase-functions/v2");
const API_BASE = 'https://api.cryptomus.com';
/** IP from which Cryptomus sends webhooks (optional inbound check). */
exports.CRYPTOMUS_WEBHOOK_IP = '91.227.144.54';
exports.CRYPTOMUS_SECRETS = [
    'CRYPTOMUS_MERCHANT_ID',
    'CRYPTOMUS_PAYMENT_API_KEY',
    'CRYPTOMUS_PAYOUT_API_KEY',
];
function getMerchantId() {
    return process.env.CRYPTOMUS_MERCHANT_ID?.trim() ?? '';
}
function getPaymentApiKey() {
    return process.env.CRYPTOMUS_PAYMENT_API_KEY?.trim() ?? '';
}
function getPayoutApiKey() {
    return process.env.CRYPTOMUS_PAYOUT_API_KEY?.trim() ?? '';
}
/** JSON body serialized like Cryptomus PHP (slashes escaped). */
function serializeCryptomusBody(data) {
    return JSON.stringify(data).replace(/\//g, '\\/');
}
function signCryptomusBody(data, apiKey) {
    const encoded = Buffer.from(serializeCryptomusBody(data), 'utf8').toString('base64');
    return crypto.createHash('md5').update(encoded + apiKey, 'utf8').digest('hex');
}
function verifyCryptomusWebhook(body, apiKey) {
    const sign = body.sign;
    if (typeof sign !== 'string' || !apiKey)
        return false;
    const payload = { ...body };
    delete payload.sign;
    return signCryptomusBody(payload, apiKey) === sign;
}
function parseCryptomusError(message) {
    return { key: 'api_error', message: message.trim() || 'Cryptomus API error' };
}
async function cryptomusRequest(path, body, keyType) {
    const merchant = getMerchantId();
    const apiKey = keyType === 'payout' ? getPayoutApiKey() : getPaymentApiKey();
    if (!merchant || !apiKey) {
        throw new Error('Cryptomus API not configured');
    }
    const sign = signCryptomusBody(body, apiKey);
    const res = await fetch(`${API_BASE}${path}`, {
        method: 'POST',
        headers: {
            merchant,
            sign,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
    });
    const json = (await res.json());
    if (!res.ok || json.state !== 0 || json.result == null) {
        const detail = json.message ||
            Object.values(json.errors ?? {})
                .flat()
                .join(', ') ||
            `Cryptomus HTTP ${res.status}`;
        v2_1.logger.warn('cryptomusRequest failed', { path, detail });
        throw new Error(detail);
    }
    return json.result;
}
function getPaymentWebhookUrl() {
    const explicit = process.env.CRYPTOMUS_PAYMENT_WEBHOOK_URL?.trim();
    if (explicit)
        return explicit;
    const projectId = process.env.GCLOUD_PROJECT || process.env.GCP_PROJECT || 'studio-504420323-4ac72';
    return `https://us-central1-${projectId}.cloudfunctions.net/cryptomusPaymentWebhook`;
}
function getPayoutWebhookUrl() {
    const explicit = process.env.CRYPTOMUS_PAYOUT_WEBHOOK_URL?.trim();
    if (explicit)
        return explicit;
    const projectId = process.env.GCLOUD_PROJECT || process.env.GCP_PROJECT || 'studio-504420323-4ac72';
    return `https://us-central1-${projectId}.cloudfunctions.net/cryptomusPayoutWebhook`;
}
function isCryptomusConfigured() {
    return Boolean(getMerchantId() && getPaymentApiKey() && getPayoutApiKey());
}
function getCryptomusAutomationDiagnostics() {
    const merchantId = Boolean(getMerchantId());
    const paymentApiKey = Boolean(getPaymentApiKey());
    const payoutApiKey = Boolean(getPayoutApiKey());
    return {
        configured: merchantId && paymentApiKey && payoutApiKey,
        merchantId,
        paymentApiKey,
        payoutApiKey,
    };
}
async function createCryptomusPayment(input) {
    return cryptomusRequest('/v1/payment', {
        amount: String(input.amountUsd),
        currency: 'USD',
        to_currency: input.toCurrency,
        network: input.network,
        order_id: input.orderId,
        url_callback: getPaymentWebhookUrl(),
        lifetime: input.lifetimeSec ?? 3600,
        is_payment_multiple: false,
    }, 'payment');
}
async function getCryptomusPaymentInfo(ref) {
    const body = {};
    if (ref.uuid)
        body.uuid = ref.uuid;
    if (ref.orderId)
        body.order_id = ref.orderId;
    return cryptomusRequest('/v1/payment/info', body, 'payment');
}
async function getCryptomusPaymentServices() {
    return cryptomusRequest('/v1/payment/services', {}, 'payment');
}
async function createCryptomusPayout(input) {
    return cryptomusRequest('/v1/payout', {
        amount: input.amountUsd.toFixed(2),
        currency: 'USD',
        to_currency: input.toCurrency,
        network: input.network,
        from_currency: 'USDT',
        order_id: input.orderId,
        address: input.address,
        is_subtract: true,
        url_callback: getPayoutWebhookUrl(),
    }, 'payout');
}
async function getCryptomusPayoutInfo(ref) {
    const body = {};
    if (ref.uuid)
        body.uuid = ref.uuid;
    if (ref.orderId)
        body.order_id = ref.orderId;
    return cryptomusRequest('/v1/payout/info', body, 'payout');
}
/** Business wallet balances (USDT, BTC, …). */
async function getCryptomusWalletBalances() {
    try {
        return await cryptomusRequest('/v1/balance', {}, 'payment');
    }
    catch (err) {
        v2_1.logger.warn('getCryptomusWalletBalances fallback empty', {
            msg: err instanceof Error ? err.message : String(err),
        });
        return [];
    }
}
//# sourceMappingURL=cryptomus.js.map