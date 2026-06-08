"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buySurpriseBox = void 0;
const logger_1 = require("firebase-functions/logger");
const callable_1 = require("./callable");
const security_1 = require("./security");
const firebaseAdmin_1 = require("./firebaseAdmin");
const systemBuybackPricing_1 = require("./systemBuybackPricing");
const BOX_BULK_QUANTITIES = [1, 3, 5, 10];
const VALID_LINES = new Set([
    'spark',
    'andromeda',
    'nebula',
    'titangrid',
    'voidrunner',
    'genesisprime',
]);
const SURPRISE_BOXES = [
    { line: 'spark', name: 'Caja SPARK', price: 1, weights: [40, 28, 18, 10, 4] },
    { line: 'andromeda', name: 'Caja ANDROMEDA', price: 1.5, weights: [38, 28, 18, 11, 5] },
    { line: 'nebula', name: 'Caja NEBULA', price: 2.5, weights: [35, 27, 20, 12, 6] },
    { line: 'titangrid', name: 'Caja TITAN-GRID', price: 4, weights: [34, 26, 21, 13, 6] },
    { line: 'voidrunner', name: 'Caja VOID-RUNNER', price: 6, weights: [32, 25, 22, 14, 7] },
    { line: 'genesisprime', name: 'Caja GENESIS-PRIME', price: 9, weights: [30, 24, 23, 15, 8] },
];
const SERIES_LABELS = {
    spark: 'SPARK',
    andromeda: 'ANDROMEDA',
    nebula: 'NEBULA',
    titangrid: 'TITAN-GRID',
    voidrunner: 'VOID-RUNNER',
    genesisprime: 'GENESIS-PRIME',
};
function makeFragmentId(line, step) {
    return `${line}-evo-${step}`;
}
function getFragmentLabel(line, step) {
    return `${SERIES_LABELS[line]} · EVO ${step}`;
}
function pickWeightedFragmentStep(weights) {
    const total = weights.reduce((a, b) => a + b, 0);
    let roll = Math.random() * total;
    for (let i = 0; i < 5; i++) {
        roll -= weights[i];
        if (roll <= 0)
            return (i + 1);
    }
    return 5;
}
function rollSurpriseBox(line) {
    const box = SURPRISE_BOXES.find((b) => b.line === line);
    if (!box)
        return [];
    const results = [];
    for (let i = 0; i < systemBuybackPricing_1.FRAGMENTS_PER_BOX; i++) {
        const step = pickWeightedFragmentStep(box.weights);
        const fragmentId = makeFragmentId(line, step);
        results.push({
            fragmentId,
            label: getFragmentLabel(line, step),
            step,
        });
    }
    return results;
}
function formatBoxRollSummary(rolls) {
    const counts = new Map();
    for (const r of rolls) {
        counts.set(r.label, (counts.get(r.label) ?? 0) + 1);
    }
    return [...counts.entries()].map(([label, n]) => `${label} ×${n}`).join(' · ');
}
function parseLine(raw) {
    if (typeof raw !== 'string')
        return null;
    const line = raw.trim().toLowerCase();
    return VALID_LINES.has(line) ? line : null;
}
exports.buySurpriseBox = (0, callable_1.economyOnCall)('buySurpriseBox', async (data, auth) => {
    try {
        if (!auth) {
            throw new callable_1.HttpsError('unauthenticated', 'Must be authenticated');
        }
        const uid = auth.uid;
        const line = parseLine(data?.line);
        if (!line) {
            throw new callable_1.HttpsError('invalid-argument', 'Box not available');
        }
        const box = SURPRISE_BOXES.find((b) => b.line === line);
        if (!box) {
            throw new callable_1.HttpsError('invalid-argument', 'Box not available');
        }
        const qty = Math.floor(Number(data?.quantity ?? 1));
        if (!BOX_BULK_QUANTITIES.includes(qty)) {
            throw new callable_1.HttpsError('invalid-argument', 'Invalid quantity (1, 3, 5 or 10)');
        }
        const totalCost = (0, security_1.round2)(box.price * qty);
        const result = await firebaseAdmin_1.db.runTransaction(async (transaction) => {
            const userRef = firebaseAdmin_1.db.collection('users').doc(uid);
            const userSnap = await transaction.get(userRef);
            if (!userSnap.exists) {
                throw new callable_1.HttpsError('not-found', 'User not found');
            }
            const userData = userSnap.data();
            (0, security_1.assertBalance)(userData.balance);
            if (userData.balance < totalCost) {
                throw new callable_1.HttpsError('failed-precondition', 'Insufficient balance');
            }
            const fragments = { ...(userData.fragments ?? {}) };
            const rolls = [];
            for (let i = 0; i < qty; i++) {
                const boxRolls = rollSurpriseBox(line);
                rolls.push(...boxRolls);
                for (const roll of boxRolls) {
                    fragments[roll.fragmentId] = (fragments[roll.fragmentId] ?? 0) + 1;
                }
            }
            const newBalance = (0, security_1.round2)(userData.balance - totalCost);
            (0, security_1.assertBalance)(newBalance);
            const now = Date.now();
            transaction.update(userRef, {
                balance: newBalance,
                fragments,
                updatedAt: now,
            });
            const label = qty === 1 ? box.name : `${qty}× ${box.name}`;
            return {
                success: true,
                message: `Opened ${label}: ${formatBoxRollSummary(rolls)}`,
                data: {
                    rolls,
                    quantity: qty,
                    totalCost,
                    newBalance,
                    fragments,
                },
            };
        });
        logger_1.logger.info('buySurpriseBox completed', { uid, line, quantity: qty });
        return result;
    }
    catch (error) {
        logger_1.logger.error('buySurpriseBox error:', error);
        if (error instanceof callable_1.HttpsError) {
            throw error;
        }
        const message = error instanceof Error ? error.message : 'Could not open box';
        throw new callable_1.HttpsError('internal', message);
    }
});
//# sourceMappingURL=surpriseBoxes.js.map