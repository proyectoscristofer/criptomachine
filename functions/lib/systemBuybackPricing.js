"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SYSTEM_SELL_COOLDOWN_MS = exports.SYSTEM_SELL_COOLDOWN_MINUTES = exports.FRAGMENTS_PER_BOX = exports.FRAGMENTS_REQUIRED_FOR_EVOLUTION = exports.SYSTEM_BUYBACK_CATALOG_CAP = exports.SYSTEM_BUYBACK_DISCOUNT = void 0;
exports.getSystemBuybackPrice = getSystemBuybackPrice;
const machines_1 = require("./machines");
const machineBalance_1 = require("./machineBalance");
/** Descuento al vender al sistema (30 % menos del coste base) */
exports.SYSTEM_BUYBACK_DISCOUNT = 0.3;
exports.SYSTEM_BUYBACK_CATALOG_CAP = 0.85;
exports.FRAGMENTS_REQUIRED_FOR_EVOLUTION = 10;
exports.FRAGMENTS_PER_BOX = 3;
exports.SYSTEM_SELL_COOLDOWN_MINUTES = 5;
exports.SYSTEM_SELL_COOLDOWN_MS = exports.SYSTEM_SELL_COOLDOWN_MINUTES * 60 * 1000;
const SERIES_LINES = [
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
];
const SURPRISE_BOXES = [
    { line: 'spark', price: 1, weights: [40, 28, 18, 10, 4] },
    { line: 'andromeda', price: 1.5, weights: [38, 28, 18, 11, 5] },
    { line: 'nebula', price: 2.5, weights: [35, 27, 20, 12, 6] },
    { line: 'titangrid', price: 4, weights: [34, 26, 21, 13, 6] },
    { line: 'voidrunner', price: 6, weights: [32, 25, 22, 14, 7] },
    { line: 'genesisprime', price: 9, weights: [30, 24, 23, 15, 8] },
    { line: 'ironfoundry', price: (0, machineBalance_1.surpriseBoxPriceForIndustrialV1)(380), weights: [28, 24, 22, 16, 10] },
    { line: 'coredrill', price: (0, machineBalance_1.surpriseBoxPriceForIndustrialV1)(420), weights: [27, 24, 22, 17, 10] },
    { line: 'fluxreactor', price: (0, machineBalance_1.surpriseBoxPriceForIndustrialV1)(460), weights: [26, 23, 22, 18, 11] },
    { line: 'steelforge', price: (0, machineBalance_1.surpriseBoxPriceForIndustrialV1)(500), weights: [25, 23, 21, 19, 12] },
    { line: 'gridmaster', price: (0, machineBalance_1.surpriseBoxPriceForIndustrialV1)(540), weights: [24, 22, 21, 20, 13] },
    { line: 'megahash', price: (0, machineBalance_1.surpriseBoxPriceForIndustrialV1)(580), weights: [23, 22, 20, 21, 14] },
];
const TYPE_META = {};
for (let si = 0; si < machineBalance_1.MACHINE_SERIES_BALANCE.length; si++) {
    const series = machineBalance_1.MACHINE_SERIES_BALANCE[si];
    const line = SERIES_LINES[si];
    series.types.forEach((type, tierIndex) => {
        TYPE_META[type] = { line, tierIndex };
    });
}
if (TYPE_META['Andromeda-V0']) {
    TYPE_META['AntMiner-Alpha'] = TYPE_META['Andromeda-V0'];
    TYPE_META['Fusion-Level2-Alpha'] = TYPE_META['Andromeda-V1'];
}
if (TYPE_META['Nebula-V2']) {
    TYPE_META['WhatsMiner-Beta'] = TYPE_META['Nebula-V2'];
}
function round2(n) {
    return Math.round(n * 100) / 100;
}
function expectedCostForEvolutionFragments(line, step) {
    const box = SURPRISE_BOXES.find((b) => b.line === line);
    if (!box)
        return 0;
    const weight = box.weights[step - 1];
    const total = box.weights.reduce((a, b) => a + b, 0);
    const expectedPerBox = (exports.FRAGMENTS_PER_BOX * weight) / total;
    const boxesNeeded = exports.FRAGMENTS_REQUIRED_FOR_EVOLUTION / expectedPerBox;
    return round2(boxesNeeded * box.price);
}
function getSystemBuybackPrice(machineType) {
    const cfg = machines_1.MACHINE_CONFIGS[machineType];
    const meta = TYPE_META[machineType];
    if (!cfg || !meta)
        return 0;
    let fragmentCost = 0;
    for (let step = 1; step <= meta.tierIndex; step++) {
        fragmentCost += expectedCostForEvolutionFragments(meta.line, step);
    }
    fragmentCost = round2(fragmentCost);
    const catalogPrice = cfg.price;
    const baseCost = round2(catalogPrice + fragmentCost);
    const discountedPrice = round2(baseCost * (1 - exports.SYSTEM_BUYBACK_DISCOUNT));
    const catalogCap = round2(catalogPrice * exports.SYSTEM_BUYBACK_CATALOG_CAP);
    return round2(Math.min(discountedPrice, catalogCap));
}
//# sourceMappingURL=systemBuybackPricing.js.map