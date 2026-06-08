"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.fetchAdminCustodyAlert = fetchAdminCustodyAlert;
const v2_1 = require("firebase-functions/v2");
const firebaseAdmin_1 = require("./firebaseAdmin");
const nowpayments_1 = require("./nowpayments");
/** Margen mínimo sobre retiros pendientes antes de alertar */
const WITHDRAWAL_COVERAGE_BUFFER = 1.2;
/** Reserva mínima operativa en USD */
const MIN_USD_RESERVE = 50;
function isStablecoinCurrency(currency) {
    const c = currency.toLowerCase();
    return (c.includes('usdt') ||
        c.includes('usdc') ||
        c === 'busd' ||
        c === 'dai' ||
        c === 'usd');
}
async function currencyToUsd(currency, amount) {
    if (amount <= 0)
        return 0;
    if (isStablecoinCurrency(currency))
        return amount;
    try {
        const est = await (0, nowpayments_1.getNowPaymentsEstimate)(amount, currency.toLowerCase(), 'usd');
        return est.estimated_amount;
    }
    catch (err) {
        v2_1.logger.warn('custodyBalance estimate failed', { currency, amount, err });
        return 0;
    }
}
async function sumOpenWithdrawalsUsd() {
    const snap = await firebaseAdmin_1.db.collection('withdrawals').where('status', 'in', ['pending', 'processing']).get();
    let total = 0;
    snap.forEach((doc) => {
        total += Number(doc.data().netMcm) || 0;
    });
    return Math.round(total * 100) / 100;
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
        mode: (0, nowpayments_1.getNowPaymentsModeLabel)(),
        fetchedAt,
    };
    try {
        const [balance, openWithdrawalsUsd] = await Promise.all([
            (0, nowpayments_1.getNowPaymentsBalance)(),
            sumOpenWithdrawalsUsd(),
        ]);
        const lines = [];
        let availableUsd = 0;
        let pendingUsd = 0;
        for (const [currency, entry] of Object.entries(balance)) {
            const [availUsd, pendUsd] = await Promise.all([
                currencyToUsd(currency, entry.amount),
                currencyToUsd(currency, entry.pendingAmount),
            ]);
            availableUsd += availUsd;
            pendingUsd += pendUsd;
            if (entry.amount > 0 || entry.pendingAmount > 0) {
                lines.push({
                    currency,
                    amount: entry.amount,
                    pendingAmount: entry.pendingAmount,
                    usdEstimate: Math.round(availUsd * 100) / 100,
                });
            }
        }
        availableUsd = Math.round(availableUsd * 100) / 100;
        pendingUsd = Math.round(pendingUsd * 100) / 100;
        const requiredUsd = Math.max(openWithdrawalsUsd * WITHDRAWAL_COVERAGE_BUFFER, MIN_USD_RESERVE);
        const coverageRatio = mcmInCirculation > 0 ? Math.round((availableUsd / mcmInCirculation) * 1000) / 1000 : 0;
        return {
            ...base,
            availableUsd,
            pendingUsd,
            openWithdrawalsUsd,
            coverageRatio,
            lowLiquidity: availableUsd < requiredUsd,
            lines: lines.sort((a, b) => b.usdEstimate - a.usdEstimate),
        };
    }
    catch (err) {
        const rawMessage = err instanceof Error ? err.message : 'Error leyendo balance NOWPayments';
        const parsed = (0, nowpayments_1.parseNowPaymentsError)(rawMessage);
        v2_1.logger.error('fetchAdminCustodyAlert failed', {
            message: parsed.message,
            errorKey: parsed.key,
            rejectedIp: parsed.rejectedIp,
        });
        return {
            ...base,
            lowLiquidity: true,
            error: parsed.message,
            errorKey: parsed.key,
            rejectedIp: parsed.rejectedIp,
        };
    }
}
//# sourceMappingURL=custodyBalance.js.map