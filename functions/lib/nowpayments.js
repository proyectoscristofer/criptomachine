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
exports.isNowPaymentsSandbox = isNowPaymentsSandbox;
exports.getNowPaymentsModeLabel = getNowPaymentsModeLabel;
exports.getNowPaymentsApiKey = getNowPaymentsApiKey;
exports.getNowPaymentsIpnSecret = getNowPaymentsIpnSecret;
exports.getWebhookUrl = getWebhookUrl;
exports.getPayoutWebhookUrl = getPayoutWebhookUrl;
exports.getNowPaymentsEmail = getNowPaymentsEmail;
exports.getNowPaymentsPassword = getNowPaymentsPassword;
exports.getNowPaymentsPayout2faSecret = getNowPaymentsPayout2faSecret;
exports.parseNowPaymentsError = parseNowPaymentsError;
exports.createNowPayment = createNowPayment;
exports.getNowPaymentsEstimate = getNowPaymentsEstimate;
exports.getNowPaymentsMinAmountUsd = getNowPaymentsMinAmountUsd;
exports.validateUsdMeetsCryptoMinimum = validateUsdMeetsCryptoMinimum;
exports.getNowPaymentsBalance = getNowPaymentsBalance;
exports.getNowPaymentStatus = getNowPaymentStatus;
exports.authenticateNowPayments = authenticateNowPayments;
exports.createNowPayout = createNowPayout;
exports.verifyNowPayout = verifyNowPayout;
exports.getNowPayoutStatus = getNowPayoutStatus;
exports.verifyNowPaymentsSignature = verifyNowPaymentsSignature;
const crypto = __importStar(require("crypto"));
const SANDBOX_BASE = 'https://api-sandbox.nowpayments.io/v1';
const LIVE_BASE = 'https://api.nowpayments.io/v1';
function isNowPaymentsSandbox() {
    const raw = process.env.NOWPAYMENTS_SANDBOX?.trim().toLowerCase();
    return raw === 'true' || raw === '1' || raw === 'yes';
}
function getNowPaymentsModeLabel() {
    return isNowPaymentsSandbox() ? 'sandbox' : 'live';
}
function getNowPaymentsApiKey() {
    const sandboxKey = process.env.NOWPAYMENTS_SANDBOX_API_KEY?.trim();
    if (isNowPaymentsSandbox() && sandboxKey)
        return sandboxKey;
    return process.env.NOWPAYMENTS_API_KEY?.trim() ?? '';
}
function getNowPaymentsIpnSecret() {
    const sandboxSecret = process.env.NOWPAYMENTS_SANDBOX_IPN_SECRET?.trim();
    if (isNowPaymentsSandbox() && sandboxSecret)
        return sandboxSecret;
    return process.env.NOWPAYMENTS_IPN_SECRET?.trim() ?? '';
}
function apiBase() {
    return isNowPaymentsSandbox() ? SANDBOX_BASE : LIVE_BASE;
}
function getWebhookUrl() {
    const explicit = process.env.NOWPAYMENTS_WEBHOOK_URL?.trim();
    if (explicit)
        return explicit;
    const projectId = process.env.GCLOUD_PROJECT ||
        process.env.GCP_PROJECT ||
        'studio-504420323-4ac72';
    return `https://us-central1-${projectId}.cloudfunctions.net/nowPaymentsWebhook`;
}
function getPayoutWebhookUrl() {
    const explicit = process.env.NOWPAYMENTS_PAYOUT_WEBHOOK_URL?.trim();
    if (explicit)
        return explicit;
    const projectId = process.env.GCLOUD_PROJECT ||
        process.env.GCP_PROJECT ||
        'studio-504420323-4ac72';
    return `https://us-central1-${projectId}.cloudfunctions.net/nowPaymentsPayoutWebhook`;
}
function getNowPaymentsEmail() {
    return process.env.NOWPAYMENTS_EMAIL?.trim() ?? '';
}
function getNowPaymentsPassword() {
    return process.env.NOWPAYMENTS_PASSWORD?.trim() ?? '';
}
function getNowPaymentsPayout2faSecret() {
    return process.env.NOWPAYMENTS_PAYOUT_2FA_SECRET?.trim() ?? '';
}
/** Parses NOWPayments API error text (e.g. "Access denied | Invalid IP - …"). */
function parseNowPaymentsError(message) {
    const trimmed = message.trim();
    const invalidIpMatch = trimmed.match(/Invalid\s+IP\s*[-–—]\s*([^\s\]]+)/i);
    if (invalidIpMatch || /invalid\s+ip/i.test(trimmed)) {
        return {
            key: 'invalid_ip',
            message: trimmed,
            rejectedIp: invalidIpMatch?.[1],
        };
    }
    return { key: 'api_error', message: trimmed };
}
async function createNowPayment(payload) {
    const apiKey = getNowPaymentsApiKey();
    if (!apiKey) {
        throw new Error('NOWPAYMENTS_API_KEY not configured');
    }
    const res = await fetch(`${apiBase()}/payment`, {
        method: 'POST',
        headers: {
            'x-api-key': apiKey,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            ...payload,
            is_fixed_rate: payload.is_fixed_rate ?? true,
            is_fee_paid_by_user: payload.is_fee_paid_by_user ?? true,
        }),
    });
    const body = (await res.json());
    if (!res.ok) {
        const mode = getNowPaymentsModeLabel();
        throw new Error(`${body.message || `NOWPayments error ${res.status}`} [${mode} @ ${apiBase()}]`);
    }
    return body;
}
/** Margen sobre el mínimo API: el tipo de cambio cambia entre consulta y pago */
const MIN_AMOUNT_BUFFER = 1.15;
function rateQueryParams(options) {
    return {
        fiat_equivalent: 'usd',
        is_fixed_rate: String(options.isFixedRate),
        is_fee_paid_by_user: String(options.isFeePaidByUser),
    };
}
async function fetchMinAmount(params) {
    const apiKey = getNowPaymentsApiKey();
    if (!apiKey) {
        throw new Error('NOWPAYMENTS_API_KEY not configured');
    }
    const res = await fetch(`${apiBase()}/min-amount?${params}`, {
        headers: { 'x-api-key': apiKey },
    });
    const body = (await res.json());
    if (!res.ok) {
        throw new Error(body.message || `NOWPayments min-amount error ${res.status}`);
    }
    return body;
}
async function getNowPaymentsEstimate(amount, currencyFrom, currencyTo) {
    const apiKey = getNowPaymentsApiKey();
    if (!apiKey) {
        throw new Error('NOWPAYMENTS_API_KEY not configured');
    }
    const params = new URLSearchParams({
        amount: String(amount),
        currency_from: currencyFrom,
        currency_to: currencyTo,
    });
    const res = await fetch(`${apiBase()}/estimate?${params}`, {
        headers: { 'x-api-key': apiKey },
    });
    const body = (await res.json());
    if (!res.ok) {
        throw new Error(body.message || `NOWPayments estimate error ${res.status}`);
    }
    if (!Number.isFinite(body.estimated_amount) || body.estimated_amount <= 0) {
        throw new Error('NOWPayments estimate missing estimated_amount');
    }
    return body;
}
async function getNowPaymentsMinAmountUsd(payCurrency, options) {
    const base = rateQueryParams(options);
    const candidates = [];
    const pairAttempts = [
        new URLSearchParams({ ...base, currency_from: 'usd', currency_to: payCurrency }),
        new URLSearchParams({ ...base, currency_from: payCurrency, currency_to: payCurrency }),
    ];
    for (const params of pairAttempts) {
        try {
            const body = await fetchMinAmount(params);
            if (typeof body.fiat_equivalent === 'number' && body.fiat_equivalent > 0) {
                candidates.push(body.fiat_equivalent);
            }
            if (body.min_amount > 0) {
                const est = await getNowPaymentsEstimate(body.min_amount, payCurrency, 'usd');
                candidates.push(est.estimated_amount);
            }
        }
        catch {
            // try next pair
        }
    }
    if (candidates.length === 0) {
        throw new Error('NOWPayments min-amount failed');
    }
    const raw = Math.max(...candidates);
    return Math.ceil(raw * MIN_AMOUNT_BUFFER * 100) / 100;
}
/** Comprueba que el USD solicitado genera suficiente crypto según /estimate vs /min-amount */
async function validateUsdMeetsCryptoMinimum(amountUsd, payCurrency, options) {
    const minUsd = await getNowPaymentsMinAmountUsd(payCurrency, options);
    if (amountUsd < minUsd) {
        return { ok: false, minUsd, payCrypto: 0, minCrypto: 0 };
    }
    try {
        const mono = await fetchMinAmount(new URLSearchParams({
            ...rateQueryParams(options),
            currency_from: payCurrency,
            currency_to: payCurrency,
        }));
        const estimate = await getNowPaymentsEstimate(amountUsd, 'usd', payCurrency);
        const minCrypto = mono.min_amount;
        if (estimate.estimated_amount + 1e-9 < minCrypto) {
            return {
                ok: false,
                minUsd,
                payCrypto: estimate.estimated_amount,
                minCrypto,
            };
        }
    }
    catch {
        // Si estimate/min-amount falla, confiamos en minUsd con buffer
    }
    return { ok: true };
}
async function getNowPaymentsBalance() {
    const apiKey = getNowPaymentsApiKey();
    if (!apiKey) {
        throw new Error('NOWPAYMENTS_API_KEY not configured');
    }
    const res = await fetch(`${apiBase()}/balance`, {
        headers: { 'x-api-key': apiKey },
    });
    const body = (await res.json());
    if (!res.ok) {
        throw new Error(body.message || `NOWPayments balance error ${res.status}`);
    }
    const parsed = {};
    for (const [currency, entry] of Object.entries(body)) {
        if (currency === 'message' || !entry || typeof entry !== 'object')
            continue;
        const amount = Number(entry.amount);
        const pendingAmount = Number(entry.pendingAmount);
        if (!Number.isFinite(amount))
            continue;
        parsed[currency] = {
            amount,
            pendingAmount: Number.isFinite(pendingAmount) ? pendingAmount : 0,
        };
    }
    return parsed;
}
async function getNowPaymentStatus(paymentId) {
    const apiKey = getNowPaymentsApiKey();
    if (!apiKey) {
        throw new Error('NOWPAYMENTS_API_KEY not configured');
    }
    const res = await fetch(`${apiBase()}/payment/${paymentId}`, {
        headers: { 'x-api-key': apiKey },
    });
    const body = (await res.json());
    if (!res.ok) {
        throw new Error(body.message || `NOWPayments error ${res.status}`);
    }
    return body;
}
function sortPayload(obj) {
    return Object.keys(obj)
        .sort()
        .reduce((acc, key) => {
        const val = obj[key];
        acc[key] =
            val !== null && typeof val === 'object' && !Array.isArray(val)
                ? sortPayload(val)
                : val;
        return acc;
    }, {});
}
async function authenticateNowPayments() {
    const email = getNowPaymentsEmail();
    const password = getNowPaymentsPassword();
    if (!email || !password) {
        throw new Error('NOWPAYMENTS_EMAIL and NOWPAYMENTS_PASSWORD required for payouts');
    }
    const res = await fetch(`${apiBase()}/auth`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
    });
    const body = (await res.json());
    if (!res.ok || !body.token) {
        throw new Error(body.message || `NOWPayments auth error ${res.status}`);
    }
    return body.token;
}
async function createNowPayout(payload, jwt) {
    const apiKey = getNowPaymentsApiKey();
    if (!apiKey) {
        throw new Error('NOWPAYMENTS_API_KEY not configured');
    }
    const res = await fetch(`${apiBase()}/payout`, {
        method: 'POST',
        headers: {
            'x-api-key': apiKey,
            Authorization: `Bearer ${jwt}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
    });
    const body = (await res.json());
    if (!res.ok || !body.id) {
        throw new Error(body.message || `NOWPayments payout error ${res.status}`);
    }
    return body;
}
async function verifyNowPayout(batchId, verificationCode, jwt) {
    const apiKey = getNowPaymentsApiKey();
    if (!apiKey) {
        throw new Error('NOWPAYMENTS_API_KEY not configured');
    }
    const res = await fetch(`${apiBase()}/payout/${batchId}/verify`, {
        method: 'POST',
        headers: {
            'x-api-key': apiKey,
            Authorization: `Bearer ${jwt}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ verification_code: verificationCode }),
    });
    const body = (await res.json());
    if (!res.ok) {
        throw new Error(body.message || `NOWPayments payout verify error ${res.status}`);
    }
}
async function getNowPayoutStatus(payoutId) {
    const apiKey = getNowPaymentsApiKey();
    if (!apiKey) {
        throw new Error('NOWPAYMENTS_API_KEY not configured');
    }
    const res = await fetch(`${apiBase()}/payout/${payoutId}`, {
        headers: { 'x-api-key': apiKey },
    });
    const body = (await res.json());
    if (!res.ok) {
        throw new Error(body.message || `NOWPayments payout status error ${res.status}`);
    }
    return body;
}
function verifyNowPaymentsSignature(body, signatureHeader) {
    const secret = getNowPaymentsIpnSecret();
    if (!secret || !signatureHeader)
        return false;
    const sorted = sortPayload(body);
    const payload = JSON.stringify(sorted);
    const expected = crypto.createHmac('sha512', secret).update(payload).digest('hex');
    if (expected.length !== signatureHeader.length)
        return false;
    try {
        return crypto.timingSafeEqual(Buffer.from(expected, 'utf8'), Buffer.from(signatureHeader, 'utf8'));
    }
    catch {
        return false;
    }
}
//# sourceMappingURL=nowpayments.js.map