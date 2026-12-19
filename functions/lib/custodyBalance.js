"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.canPayoutWithdrawal = canPayoutWithdrawal;
exports.fetchAdminCustodyAlert = fetchAdminCustodyAlert;
const v2_1 = require("firebase-functions/v2");
const firebaseAdmin_1 = require("./firebaseAdmin");
const paykassa_1 = require("./paykassa");
const depositConfig_1 = require("./config/depositConfig");
const withdrawPayoutConfig_1 = require("./config/withdrawPayoutConfig");
/** Margen mínimo sobre retiros pendientes antes de alertar */
const WITHDRAWAL_COVERAGE_BUFFER = 1.2;
/** Reserva mínima operativa en USD */
const MIN_USD_RESERVE = 50;
/** PayKassa balance keys (api_get_shop_balance). */
const PAYKASSA_BALANCE_KEYS = {
    USDT_BSC: 'binancesmartchain_bep20_usdt',
    BTC: 'bitcoin_btc',
    USDT_TRX: 'tron_trc20_usdt',
    TRX: 'tron_trx',
};
const CUSTODY_SYSTEMS = [
    ...new Set([
        ...Object.values(depositConfig_1.CRYPTO_PAY_CURRENCIES).map((entry) => entry.systemId),
        ...Object.values(withdrawPayoutConfig_1.WITHDRAWAL_NETWORK_PAYOUT),
        paykassa_1.PAYKASSA_SYSTEMS.BSC_BEP20,
        paykassa_1.PAYKASSA_SYSTEMS.BTC,
    ]),
];
function isStablecoinSystem(systemId) {
    return systemId === paykassa_1.PAYKASSA_SYSTEMS.BSC_BEP20;
}
async function balanceToUsd(systemId, amount) {
    if (amount <= 0)
        return 0;
    if (isStablecoinSystem(systemId)) {
        return Math.round(amount * 100) / 100;
    }
    try {
        const cryptoPerUsd = await (0, paykassa_1.convertUsdToPaykassaCrypto)(systemId, 'BTC', 1);
        if (!Number.isFinite(cryptoPerUsd) || cryptoPerUsd <= 0)
            return 0;
        return Math.round((amount / cryptoPerUsd) * 100) / 100;
    }
    catch (err) {
        v2_1.logger.warn('balanceToUsd quote failed', {
            systemId,
            msg: err instanceof Error ? err.message : String(err),
        });
        return 0;
    }
}
async function sumOpenWithdrawalsUsd() {
    const snap = await firebaseAdmin_1.db.collection('withdrawals').where('status', 'in', ['pending', 'processing']).get();
    let total = 0;
    snap.forEach((doc) => {
        const data = doc.data();
        if (data.payoutSystemPaused === true || data.payoutUserPaused === true)
            return;
        total += Number(data.netMcm) || 0;
    });
    return Math.round(total * 100) / 100;
}
/** Comprueba si la wallet PayKassa de la red tiene fondos para este retiro neto (USD). */
async function canPayoutWithdrawal(netMcm, network) {
    const systemId = withdrawPayoutConfig_1.WITHDRAWAL_NETWORK_PAYOUT[network];
    if (!systemId || netMcm <= 0)
        return false;
    try {
        const balances = await (0, paykassa_1.getPaykassaBalance)();
        const key = PAYKASSA_BALANCE_KEYS[network];
        const raw = key ? balances[key] : undefined;
        const amount = Number(raw) || 0;
        if (isStablecoinSystem(systemId)) {
            return amount >= netMcm;
        }
        const usdEstimate = await balanceToUsd(systemId, amount);
        return usdEstimate >= netMcm;
    }
    catch (err) {
        v2_1.logger.warn('canPayoutWithdrawal failed', {
            network,
            msg: err instanceof Error ? err.message : String(err),
        });
        return false;
    }
}
async function fetchAdminCustodyAlert(mcmInCirculation) {
    const fetchedAt = Date.now();
    const base = {
        availableUsd: 0,
        pendingUsd: 0,
        openWithdrawalsUsd: 0,
        mcmInCirculation,
        coverageRatio: 0,
        lowLiquidity: false,
        lines: [],
        provider: 'paykassa',
        fetchedAt,
    };
    if (!(0, paykassa_1.isPaykassaConfigured)()) {
        return {
            ...base,
            lowLiquidity: true,
            error: 'Depósitos no configurados en el servidor (faltan secrets de PayKassa).',
            errorKey: 'api_error',
        };
    }
    try {
        const [balances, openWithdrawalsUsd] = await Promise.all([
            (0, paykassa_1.getPaykassaBalance)(),
            sumOpenWithdrawalsUsd(),
        ]);
        const lines = [];
        let availableUsd = 0;
        for (const systemId of CUSTODY_SYSTEMS) {
            const balanceKey = keyForSystem(systemId);
            const raw = balances[balanceKey];
            const amount = Number(raw) || 0;
            const usdEstimate = await balanceToUsd(systemId, amount);
            availableUsd += usdEstimate;
            if (amount > 0 || usdEstimate > 0) {
                lines.push({
                    currency: balanceKey,
                    amount,
                    pendingAmount: 0,
                    usdEstimate: Math.round(usdEstimate * 100) / 100,
                });
            }
        }
        availableUsd = Math.round(availableUsd * 100) / 100;
        const requiredUsd = Math.max(openWithdrawalsUsd * WITHDRAWAL_COVERAGE_BUFFER, MIN_USD_RESERVE);
        const coverageRatio = mcmInCirculation > 0 ? Math.round((availableUsd / mcmInCirculation) * 1000) / 1000 : 0;
        return {
            ...base,
            availableUsd,
            pendingUsd: 0,
            openWithdrawalsUsd,
            coverageRatio,
            lowLiquidity: availableUsd < requiredUsd,
            lines: lines.sort((a, b) => b.usdEstimate - a.usdEstimate),
        };
    }
    catch (err) {
        const rawMessage = err instanceof Error ? err.message : 'Error leyendo balance PayKassa';
        const parsed = (0, paykassa_1.parsePaykassaError)(rawMessage);
        v2_1.logger.error('fetchAdminCustodyAlert failed', {
            message: parsed.message,
            errorKey: parsed.key,
        });
        return {
            ...base,
            lowLiquidity: true,
            error: parsed.message,
            errorKey: parsed.key,
        };
    }
}
function keyForSystem(systemId) {
    if (systemId === paykassa_1.PAYKASSA_SYSTEMS.BTC)
        return PAYKASSA_BALANCE_KEYS.BTC;
    if (systemId === paykassa_1.PAYKASSA_SYSTEMS.BSC_BEP20)
        return PAYKASSA_BALANCE_KEYS.USDT_BSC;
    return PAYKASSA_BALANCE_KEYS.USDT_TRX;
}
//# sourceMappingURL=custodyBalance.js.map