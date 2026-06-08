"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MACHINE_SERIES_BALANCE = exports.EVOLUTION_POWER_MULTIPLIER = exports.ENTRY_ENERGY_REFERENCE_PRICE = exports.ENTRY_TIER_PAYBACK_DAYS = exports.ENERGY_COST_SCALE = exports.REPAIR_COST_SCALE = exports.REPAIR_CYCLE_MS = exports.REPAIR_CYCLE_DAYS = exports.EVOLUTION_FUSE_COST_RATE = exports.EVOLUTION_COST_MULTIPLIER = exports.FUSION_NET_BONUS = exports.EVOLUTION_PRODUCTION_MULTIPLIER = exports.FUSION_PRODUCTION_BONUS = void 0;
exports.calcEvolutionFuseCost = calcEvolutionFuseCost;
exports.netDailyProfitFromEconomy = netDailyProfitFromEconomy;
exports.entryNetProfitFromPrice = entryNetProfitFromPrice;
exports.entryEnergyFromPrice = entryEnergyFromPrice;
exports.productionFromNetAndEnergy = productionFromNetAndEnergy;
exports.repairCostFromProduction = repairCostFromProduction;
exports.buildBaseTierEconomy = buildBaseTierEconomy;
exports.buildTierFromNetAndRepair = buildTierFromNetAndRepair;
exports.buildEvolvedTierEconomy = buildEvolvedTierEconomy;
exports.evolutionScale = evolutionScale;
exports.buildTierEconomy = buildTierEconomy;
exports.buildMachineConfigsFromSeries = buildMachineConfigsFromSeries;
exports.getFusionResultConfig = getFusionResultConfig;
/**
 * Balance compartido con el frontend — fusión: producción = 105 % × (2 × producción anterior)
 * Energía escala con producción; reparación = 1 día de producción del tier.
 * Energía diaria por serie (Alpha/Nebula $1.6 · Titan/Void $4.8 · Genesis $8).
 */
exports.FUSION_PRODUCTION_BONUS = 1.05;
exports.EVOLUTION_PRODUCTION_MULTIPLIER = exports.FUSION_PRODUCTION_BONUS * 2;
exports.FUSION_NET_BONUS = exports.FUSION_PRODUCTION_BONUS;
exports.EVOLUTION_COST_MULTIPLIER = 1.2;
exports.EVOLUTION_FUSE_COST_RATE = 0.5;
function calcEvolutionFuseCost(newTierDailyProduction) {
    return Math.round(newTierDailyProduction * exports.EVOLUTION_FUSE_COST_RATE * 100) / 100;
}
exports.REPAIR_CYCLE_DAYS = 7;
exports.REPAIR_CYCLE_MS = exports.REPAIR_CYCLE_DAYS * 24 * 60 * 60 * 1000;
/** @deprecated Reparación = producción diaria; escala extra desactivada */
exports.REPAIR_COST_SCALE = 1;
/** Escala global del coste energético diario (2 × 0.8² = 1.28, −36 % vs escala base) */
exports.ENERGY_COST_SCALE = 1.28;
/** Días de amortización del tier de entrada: neto diario = precio / días */
exports.ENTRY_TIER_PAYBACK_DAYS = 35;
/** Precio Andromeda V1 — referencia para escalar energía de series de entrada */
exports.ENTRY_ENERGY_REFERENCE_PRICE = 50;
exports.EVOLUTION_POWER_MULTIPLIER = exports.EVOLUTION_COST_MULTIPLIER;
function round2(n) {
    return Math.round(n * 100) / 100;
}
function roundEnergy(n) {
    return Math.round(n * 1000) / 1000;
}
function netDailyProfitFromEconomy(economy) {
    return round2(economy.production - economy.energyCost - economy.repairCost / exports.REPAIR_CYCLE_DAYS);
}
function scaleSeriesEnergy(energyCost) {
    return roundEnergy(energyCost * exports.ENERGY_COST_SCALE);
}
function entryNetProfitFromPrice(basePrice) {
    return round2(basePrice / exports.ENTRY_TIER_PAYBACK_DAYS);
}
function entryEnergyFromPrice(basePrice, seriesEnergy) {
    const ratio = basePrice / exports.ENTRY_ENERGY_REFERENCE_PRICE;
    return scaleSeriesEnergy(seriesEnergy * ratio);
}
function productionFromNetAndEnergy(netProfit, energyCost) {
    return round2(((netProfit + energyCost) * exports.REPAIR_CYCLE_DAYS) / (exports.REPAIR_CYCLE_DAYS - 1));
}
function repairCostFromProduction(production) {
    return round2(production);
}
function buildBaseTierEconomy(base) {
    const production = round2(base.production);
    return {
        production,
        energyCost: roundEnergy(base.energyCost),
        repairCost: repairCostFromProduction(production),
        price: Math.round(base.price),
    };
}
function buildTierFromNetAndRepair(netProfit, energyCost, price) {
    const production = productionFromNetAndEnergy(netProfit, energyCost);
    return {
        production,
        energyCost: roundEnergy(energyCost),
        repairCost: repairCostFromProduction(production),
        price: Math.round(price),
    };
}
function tierPrice(basePrice, tierIndex) {
    return Math.round(basePrice * Math.pow(exports.EVOLUTION_COST_MULTIPLIER, tierIndex));
}
function buildEvolvedTierEconomy(previous) {
    const production = round2(exports.EVOLUTION_PRODUCTION_MULTIPLIER * previous.production);
    const energyCost = roundEnergy(previous.energyCost * exports.EVOLUTION_PRODUCTION_MULTIPLIER);
    const repairCost = repairCostFromProduction(production);
    const price = Math.round(previous.price * exports.EVOLUTION_COST_MULTIPLIER);
    return { production, energyCost, repairCost, price };
}
function evolutionScale(tierIndex) {
    return Math.pow(exports.EVOLUTION_COST_MULTIPLIER, tierIndex);
}
function buildTierEconomy(base, tierIndex) {
    let economy = buildBaseTierEconomy(base);
    for (let i = 1; i <= tierIndex; i++) {
        economy = buildEvolvedTierEconomy(economy);
    }
    return economy;
}
exports.MACHINE_SERIES_BALANCE = [
    {
        types: ['Spark-V1', 'Spark-V2', 'Spark-V3', 'Spark-V4', 'Spark-V5'],
        energyCost: 1,
        basePrice: 18,
        startLevel: 1,
    },
    {
        types: [
            'Andromeda-V0',
            'Andromeda-V1',
            'Andromeda-V2',
            'Andromeda-V3',
            'Andromeda-V4',
            'Andromeda-V5',
        ],
        energyCost: 1,
        basePrice: 50,
        startLevel: 1,
    },
    {
        types: ['Nebula-V1', 'Nebula-V2', 'Nebula-V3', 'Nebula-V4', 'Nebula-V5'],
        energyCost: 1,
        basePrice: 95,
        startLevel: 1,
    },
    {
        types: [
            'TitanGrid-V1',
            'TitanGrid-V2',
            'TitanGrid-V3',
            'TitanGrid-V4',
            'TitanGrid-V5',
        ],
        energyCost: 3,
        basePrice: 150,
        startLevel: 1,
    },
    {
        types: [
            'VoidRunner-V1',
            'VoidRunner-V2',
            'VoidRunner-V3',
            'VoidRunner-V4',
            'VoidRunner-V5',
        ],
        energyCost: 3,
        basePrice: 220,
        startLevel: 1,
    },
    {
        types: [
            'GenesisPrime-V1',
            'GenesisPrime-V2',
            'GenesisPrime-V3',
            'GenesisPrime-V4',
            'GenesisPrime-V5',
        ],
        energyCost: 5,
        basePrice: 300,
        startLevel: 1,
    },
];
function buildMachineConfigsFromSeries() {
    const configs = {};
    for (const series of exports.MACHINE_SERIES_BALANCE) {
        let economy = null;
        const entryEnergy = series.basePrice < exports.ENTRY_ENERGY_REFERENCE_PRICE
            ? entryEnergyFromPrice(series.basePrice, series.energyCost)
            : scaleSeriesEnergy(series.energyCost);
        series.types.forEach((type, tierIndex) => {
            const price = tierPrice(series.basePrice, tierIndex);
            const energyCost = tierIndex === 0 ? entryEnergy : economy.energyCost;
            if (tierIndex === 0 && (series.explicitTiers?.[0] || series.basePrice > 0)) {
                const netProfit = series.explicitTiers?.[0]?.netProfit ?? entryNetProfitFromPrice(series.basePrice);
                economy = buildTierFromNetAndRepair(netProfit, entryEnergy, price);
            }
            else if (tierIndex === 0 && series.base) {
                economy = buildBaseTierEconomy({
                    ...series.base,
                    energyCost,
                    price,
                });
            }
            else if (economy) {
                economy = buildEvolvedTierEconomy(economy);
                economy = { ...economy, price };
            }
            else {
                throw new Error(`Series ${type}: sin economía para tier ${tierIndex}`);
            }
            configs[type] = {
                type,
                level: (series.startLevel ?? 1) + tierIndex,
                wearRate: 0.2,
                ...economy,
            };
        });
    }
    configs['AntMiner-Alpha'] = { ...configs['Andromeda-V0'], type: 'AntMiner-Alpha' };
    configs['Fusion-Level2-Alpha'] = {
        ...configs['Andromeda-V1'],
        type: 'Fusion-Level2-Alpha',
    };
    configs['WhatsMiner-Beta'] = { ...configs['Nebula-V1'], type: 'WhatsMiner-Beta' };
    configs['Fusion-Level2-Beta'] = { ...configs['Nebula-V2'], type: 'Fusion-Level2-Beta' };
    return configs;
}
function getFusionResultConfig(targetType) {
    return buildMachineConfigsFromSeries()[targetType] ?? null;
}
//# sourceMappingURL=machineBalance.js.map