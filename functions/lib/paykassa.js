"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PAYKASSA_SYSTEMS = exports.PAYKASSA_SECRETS = void 0;
exports.isPaykassaConfigured = isPaykassaConfigured;
exports.getPaykassaAutomationDiagnostics = getPaykassaAutomationDiagnostics;
exports.createPaykassaDeposit = createPaykassaDeposit;
exports.confirmPaykassaTransaction = confirmPaykassaTransaction;
exports.confirmPaykassaOrder = confirmPaykassaOrder;
exports.createPaykassaPayout = createPaykassaPayout;
exports.getPaykassaBalance = getPaykassaBalance;
exports.getPaykassaTxIds = getPaykassaTxIds;
exports.getPaykassaPayoutStatus = getPaykassaPayoutStatus;
exports.getPaykassaPayoutTxUrl = getPaykassaPayoutTxUrl;
exports.convertUsdToPaykassaCrypto = convertUsdToPaykassaCrypto;
exports.parsePaykassaError = parsePaykassaError;
const v2_1 = require("firebase-functions/v2");
/**
 * PayKassa payment gateway — SCI (deposits) + API (payouts).
 * Docs: https://paykassa.pro/docs/
 * SCI: https://paykassa.app/sci/0.4/index.php
 * API: https://paykassa.app/api/0.9/index.php
 */
const SCI_URL = 'https://paykassa.app/sci/0.4/index.php';
const API_URL = 'https://paykassa.app/api/0.9/index.php';
exports.PAYKASSA_SECRETS = [
    'PAYKASSA_SCI_ID',
    'PAYKASSA_SCI_KEY',
    'PAYKASSA_API_ID',
    'PAYKASSA_API_PASSWORD',
    'PAYKASSA_TEST_MODE',
];
/** PayKassa system IDs (from docs). */
exports.PAYKASSA_SYSTEMS = {
    BTC: 11,
    BSC_BEP20: 31,
};
function getSciId() {
    return process.env.PAYKASSA_SCI_ID?.trim() ?? '';
}
function getSciKey() {
    return process.env.PAYKASSA_SCI_KEY?.trim() ?? '';
}
function getApiId() {
    return process.env.PAYKASSA_API_ID?.trim() ?? '';
}
function getApiPassword() {
    return process.env.PAYKASSA_API_PASSWORD?.trim() ?? '';
}
/** Merchant ID = SCI ID (PayKassa uses the same merchant for SCI and API). */
function getShopId() {
    return getSciId();
}
function isPaykassaConfigured() {
    return Boolean(getSciId() && getSciKey() && getApiId() && getApiPassword());
}
function getPaykassaAutomationDiagnostics() {
    return {
        configured: isPaykassaConfigured(),
        sciId: Boolean(getSciId()),
        sciKey: Boolean(getSciKey()),
        apiId: Boolean(getApiId()),
        apiPassword: Boolean(getApiPassword()),
    };
}
async function paykassaPost(url, params) {
    const body = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
        if (value === undefined || value === null)
            continue;
        if (Array.isArray(value)) {
            body.set(key, JSON.stringify(value));
        }
        else {
            body.set(key, String(value));
        }
    }
    const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body.toString(),
    });
    const json = (await res.json());
    if (!res.ok || json.error) {
        const detail = json.message || `PayKassa HTTP ${res.status}`;
        v2_1.logger.warn('paykassaPost failed', { url, detail });
        throw new Error(detail);
    }
    return json.data;
}
function isTestMode() {
    return process.env.PAYKASSA_TEST_MODE?.trim().toLowerCase() === 'true';
}
function sciParams(func, extra) {
    return {
        func,
        sci_id: getSciId(),
        sci_key: getSciKey(),
        test: isTestMode(),
        ...extra,
    };
}
function apiParams(func, extra) {
    return {
        func,
        api_id: getApiId(),
        api_key: getApiPassword(),
        shop_id: getShopId(),
        test: isTestMode(),
        ...extra,
    };
}
/** Creates a deposit address (sci_create_order_get_data). */
async function createPaykassaDeposit(input) {
    if (!getSciId() || !getSciKey()) {
        throw new Error('PAYKASSA_SCI_ID / PAYKASSA_SCI_KEY not configured');
    }
    return paykassaPost(SCI_URL, sciParams('sci_create_order_get_data', {
        amount: input.amountUsd.toFixed(2),
        system: input.systemId,
        currency: input.currency,
        order_id: input.orderId,
        comment: `MCM deposit ${input.orderId}`,
    }));
}
/** Confirms a transaction notification (sci_confirm_transaction_notification). */
async function confirmPaykassaTransaction(privateHash) {
    if (!getSciId() || !getSciKey()) {
        throw new Error('PAYKASSA_SCI_ID / PAYKASSA_SCI_KEY not configured');
    }
    return paykassaPost(SCI_URL, sciParams('sci_confirm_transaction_notification', {
        private_hash: privateHash,
    }));
}
/** Confirms an order notification (sci_confirm_order). */
async function confirmPaykassaOrder(privateHash) {
    if (!getSciId() || !getSciKey()) {
        throw new Error('PAYKASSA_SCI_ID / PAYKASSA_SCI_KEY not configured');
    }
    return paykassaPost(SCI_URL, sciParams('sci_confirm_order', {
        private_hash: privateHash,
    }));
}
/** Sends a payout from the merchant balance (api_payment). */
async function createPaykassaPayout(input) {
    if (!getApiId() || !getApiPassword()) {
        throw new Error('PAYKASSA_API_ID / PAYKASSA_API_PASSWORD not configured');
    }
    const amount = input.amountCrypto < 1
        ? input.amountCrypto.toFixed(8).replace(/\.?0+$/, '')
        : input.amountCrypto.toFixed(6).replace(/\.?0+$/, '');
    return paykassaPost(API_URL, apiParams('api_payment', {
        number: input.address,
        tag: '',
        amount,
        system: input.systemId,
        currency: input.currency,
        comment: 'MCM withdrawal',
        priority: 'medium',
    }));
}
/** Merchant balances keyed like "binancesmartchain_bep20_usdt" (api_get_shop_balance). */
async function getPaykassaBalance() {
    if (!getApiId() || !getApiPassword()) {
        throw new Error('PAYKASSA_API_ID / PAYKASSA_API_PASSWORD not configured');
    }
    return paykassaPost(API_URL, apiParams('api_get_shop_balance', {}));
}
/** Txids by invoice ID (api_get_shop_txids). */
async function getPaykassaTxIds(invoiceIds) {
    if (!getApiId() || !getApiPassword()) {
        throw new Error('PAYKASSA_API_ID / PAYKASSA_API_PASSWORD not configured');
    }
    return paykassaPost(API_URL, apiParams('api_get_shop_txids', {
        invoices: invoiceIds,
    }));
}
/** Estado de un payout por su transaction id interno (api_get_shop_txids). */
async function getPaykassaPayoutStatus(transactionId) {
    const txMap = await getPaykassaTxIds([transactionId]);
    const txids = txMap?.[transactionId];
    if (Array.isArray(txids) && txids.length > 0) {
        return { status: 'completed', tx_id: txids, tx_url: txids[0] };
    }
    return { status: 'pending' };
}
/** Tx hash on-chain del payout, si ya fue transmitido. */
function getPaykassaPayoutTxUrl(result) {
    const txid = result.txid?.trim();
    if (txid)
        return txid;
    return undefined;
}
const STABLECOIN_CURRENCIES = new Set(['USDT', 'USDC', 'BUSD', 'DAI']);
/** Convierte USD → crypto para el payout. Stablecoins 1:1; BTC vía precio de mercado. */
async function convertUsdToPaykassaCrypto(systemId, currency, usdAmount) {
    if (usdAmount <= 0)
        return 0;
    if (STABLECOIN_CURRENCIES.has(currency.toUpperCase())) {
        return Math.round(usdAmount * 1e6) / 1e6;
    }
    if (systemId === exports.PAYKASSA_SYSTEMS.BTC) {
        const price = await fetchBtcUsdPrice();
        const amount = usdAmount / price;
        return Math.round(amount * 1e8) / 1e8;
    }
    throw new Error(`Unsupported payout currency: ${currency}`);
}
/** Precio BTC/USD vía Binance public API (sin key). */
async function fetchBtcUsdPrice() {
    const res = await fetch('https://api.binance.com/api/v3/ticker/price?symbol=BTCUSDT', {
        headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
        throw new Error(`BTC price fetch failed: HTTP ${res.status}`);
    }
    const json = (await res.json());
    const price = Number(json.price);
    if (!Number.isFinite(price) || price <= 0) {
        throw new Error('BTC price fetch failed: invalid price');
    }
    return price;
}
function parsePaykassaError(message) {
    return { key: 'api_error', message: message.trim() || 'PayKassa API error' };
}
//# sourceMappingURL=paykassa.js.map