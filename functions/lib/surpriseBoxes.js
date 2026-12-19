"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buySurpriseBox = exports.BOX_BULK_QUANTITIES = void 0;
exports.rollSurpriseBox = rollSurpriseBox;
exports.formatBoxRollSummary = formatBoxRollSummary;
exports.parseSurpriseBoxLine = parseSurpriseBoxLine;
const logger_1 = require("firebase-functions/logger");
const callable_1 = require("./callable");
const security_1 = require("./security");
const firebaseAdmin_1 = require("./firebaseAdmin");
const systemBuybackPricing_1 = require("./systemBuybackPricing");
const machineBalance_1 = require("./machineBalance");
exports.BOX_BULK_QUANTITIES = [1, 3, 5, 10];
const VALID_LINES = new Set([
    'spark',
    'andromeda',
    'nebula',
    'titangrid',
    'voidrunner',
    'genesisprime',
    'ironfoundry',
    'coredrill',
    'fluxreactor',
    'steelforge',
    'gridmaster',
    'megahash',
]);
const SURPRISE_BOXES = [
    { line: 'spark', name: 'Caja SPARK', price: 1, weights: [40, 28, 18, 10, 4] },
    { line: 'andromeda', name: 'Caja ANDROMEDA', price: 1.5, weights: [38, 28, 18, 11, 5] },
    { line: 'nebula', name: 'Caja NEBULA', price: 2.5, weights: [35, 27, 20, 12, 6] },
    { line: 'titangrid', name: 'Caja TITAN-GRID', price: 4, weights: [34, 26, 21, 13, 6] },
    { line: 'voidrunner', name: 'Caja VOID-RUNNER', price: 6, weights: [32, 25, 22, 14, 7] },
    { line: 'genesisprime', name: 'Caja GENESIS-PRIME', price: 9, weights: [30, 24, 23, 15, 8] },
    { line: 'ironfoundry', name: 'Caja IRON-FOUNDRY', price: (0, machineBalance_1.surpriseBoxPriceForIndustrialV1)(380), weights: [28, 24, 22, 16, 10] },
    { line: 'coredrill', name: 'Caja CORE-DRILL', price: (0, machineBalance_1.surpriseBoxPriceForIndustrialV1)(420), weights: [27, 24, 22, 17, 10] },
    { line: 'fluxreactor', name: 'Caja FLUX-REACTOR', price: (0, machineBalance_1.surpriseBoxPriceForIndustrialV1)(460), weights: [26, 23, 22, 18, 11] },
    { line: 'steelforge', name: 'Caja STEEL-FORGE', price: (0, machineBalance_1.surpriseBoxPriceForIndustrialV1)(500), weights: [25, 23, 21, 19, 12] },
    { line: 'gridmaster', name: 'Caja GRID-MASTER', price: (0, machineBalance_1.surpriseBoxPriceForIndustrialV1)(540), weights: [24, 22, 21, 20, 13] },
    { line: 'megahash', name: 'Caja MEGA-HASH', price: (0, machineBalance_1.surpriseBoxPriceForIndustrialV1)(580), weights: [23, 22, 20, 21, 14] },
];
const SERIES_LABELS = {
    spark: 'SPARK',
    andromeda: 'ANDROMEDA',
    nebula: 'NEBULA',
    titangrid: 'TITAN-GRID',
    voidrunner: 'VOID-RUNNER',
    genesisprime: 'GENESIS-PRIME',
    ironfoundry: 'IRON-FOUNDRY',
    coredrill: 'CORE-DRILL',
    fluxreactor: 'FLUX-REACTOR',
    steelforge: 'STEEL-FORGE',
    gridmaster: 'GRID-MASTER',
    megahash: 'MEGA-HASH',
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
function parseSurpriseBoxLine(raw) {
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
        const line = parseSurpriseBoxLine(data?.line);
        if (!line) {
            throw new callable_1.HttpsError('invalid-argument', 'Box not available');
        }
        const box = SURPRISE_BOXES.find((b) => b.line === line);
        if (!box) {
            throw new callable_1.HttpsError('invalid-argument', 'Box not available');
        }
        const qty = Math.floor(Number(data?.quantity ?? 1));
        if (!exports.BOX_BULK_QUANTITIES.includes(qty)) {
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
            const newBalance = (0, security_1.round2)(userData.balance - totalCost);
            (0, security_1.assertBalance)(newBalance);
            const now = Date.now();
            const inventoryRef = firebaseAdmin_1.db.collection('inventory').doc(uid);
            const inventorySnap = await transaction.get(inventoryRef);
            const unopenedBoxes = inventorySnap.exists
                ? { ...(inventorySnap.data().unopenedBoxes ?? {}) }
                : {};
            unopenedBoxes[line] = (unopenedBoxes[line] ?? 0) + qty;
            if (inventorySnap.exists) {
                transaction.update(inventoryRef, { unopenedBoxes, updatedAt: now });
            }
            else {
                transaction.set(inventoryRef, {
                    uid,
                    machines: [],
                    unopenedBoxes,
                    updatedAt: now,
                });
            }
            transaction.update(userRef, {
                balance: newBalance,
                updatedAt: now,
            });
            const label = qty === 1 ? box.name : `${qty}× ${box.name}`;
            return {
                success: true,
                message: `${label} added to inventory`,
                data: {
                    line,
                    quantity: qty,
                    totalCost,
                    newBalance,
                    destination: 'inventory',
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
        const message = error instanceof Error ? error.message : 'Could not buy box';
        throw new callable_1.HttpsError('internal', message);
    }
});
//# sourceMappingURL=surpriseBoxes.js.map