"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FRAGMENTS_REQUIRED_FOR_EVOLUTION = void 0;
exports.normalizeFusableType = normalizeFusableType;
exports.seriesUsesFragments = seriesUsesFragments;
exports.getRequiredFragmentId = getRequiredFragmentId;
const machineBalance_1 = require("./machineBalance");
const machines_1 = require("./machines");
exports.FRAGMENTS_REQUIRED_FOR_EVOLUTION = 10;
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
const LINES_USING_FRAGMENT_EVOLUTION = new Set(SERIES_LINES);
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
const LEGACY_NORMALIZE = {
    'AntMiner-Alpha': 'Andromeda-V0',
    'Fusion-Level2-Alpha': 'Andromeda-V1',
    'WhatsMiner-Beta': 'Nebula-V2',
};
function normalizeFusableType(type) {
    return LEGACY_NORMALIZE[type] ?? type;
}
function seriesUsesFragments(line) {
    return LINES_USING_FRAGMENT_EVOLUTION.has(line);
}
function getRequiredFragmentId(fromType) {
    const normalized = normalizeFusableType(fromType);
    if (!machines_1.FUSION_BY_BASE[normalized])
        return null;
    const meta = TYPE_META[normalized];
    if (!meta || !seriesUsesFragments(meta.line))
        return null;
    const step = (meta.tierIndex + 1);
    if (step < 1 || step > 5)
        return null;
    return `${meta.line}-evo-${step}`;
}
//# sourceMappingURL=fragments.js.map