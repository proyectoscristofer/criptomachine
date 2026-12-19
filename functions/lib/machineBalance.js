"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MACHINE_SERIES_BALANCE = exports.EVOLUTION_POWER_MULTIPLIER = exports.INDUSTRIAL_SERIES_BASE_ENERGY = exports.INDUSTRIAL_ENERGY_REFERENCE_PRICE = exports.INDUSTRIAL_SURPRISE_BOX_MACHINE_RATIO = exports.ENTRY_ENERGY_REFERENCE_PRICE = exports.ENERGY_TO_WEEKLY_REPAIR_TRANSFER = exports.ENERGY_COST_PLAYER_FACTOR = exports.ENTRY_TIER_PAYBACK_DAYS = exports.ENERGY_COST_SCALE = exports.REPAIR_COST_SCALE = exports.REPAIR_CYCLE_MS = exports.REPAIR_CYCLE_DAYS = exports.EVOLUTION_FUSE_COST_RATE = exports.EVOLUTION_COST_MULTIPLIER = exports.FUSION_NET_BONUS = exports.EVOLUTION_PRODUCTION_MULTIPLIER = exports.FUSION_PRODUCTION_BONUS = void 0;
exports.calcEvolutionFuseCost = calcEvolutionFuseCost;
exports.surpriseBoxPriceForIndustrialV1 = surpriseBoxPriceForIndustrialV1;
exports.industrialSeriesEnergyCost = industrialSeriesEnergyCost;
exports.netDailyProfitFromEconomy = netDailyProfitFromEconomy;
exports.entryNetProfitFromPrice = entryNetProfitFromPrice;
exports.entryEnergyFromPrice = entryEnergyFromPrice;
exports.productionFromNetAndEnergy = productionFromNetAndEnergy;
exports.repairCostFromProduction = repairCostFromProduction;
exports.applyEnergyToRepairRebalance = applyEnergyToRepairRebalance;
exports.applyEnergyProductionShareTrap = applyEnergyProductionShareTrap;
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
exports.ENTRY_TIER_PAYBACK_DAYS = 60;
/** Factor del coste energético diario (−30 % vs balance base) */
exports.ENERGY_COST_PLAYER_FACTOR = 0.7;
/** Fracción del coste energético diario (pre-descuento) sumada a la reparación semanal */
exports.ENERGY_TO_WEEKLY_REPAIR_TRANSFER = 0.3;
/** Precio Andromeda V1 — referencia para escalar energía de series de entrada */
exports.ENTRY_ENERGY_REFERENCE_PRICE = 50;
/** Precio caja sorpresa industrial ≈ % del minero V1 */
exports.INDUSTRIAL_SURPRISE_BOX_MACHINE_RATIO = 0.075;
function surpriseBoxPriceForIndustrialV1(machineV1Price) {
    return Math.round(machineV1Price * exports.INDUSTRIAL_SURPRISE_BOX_MACHINE_RATIO);
}
exports.INDUSTRIAL_ENERGY_REFERENCE_PRICE = 300;
exports.INDUSTRIAL_SERIES_BASE_ENERGY = {
    IronFoundry: 4.0,
    CoreDrill: 4.3,
    FluxReactor: 4.8,
    SteelForge: 4.6,
    GridMaster: 4.75,
    MegaHash: 4.85,
};
function industrialSeriesEnergyCost(machineV1Price, baseEnergy) {
    return round2(baseEnergy * (machineV1Price / exports.INDUSTRIAL_ENERGY_REFERENCE_PRICE));
}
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
function productionFromNetAndEnergy(netProfit, energyCost, repairCostMultiplier = 1) {
    const repairWeight = Math.min(repairCostMultiplier, exports.REPAIR_CYCLE_DAYS - 0.01);
    return round2(((netProfit + energyCost) * exports.REPAIR_CYCLE_DAYS) / (exports.REPAIR_CYCLE_DAYS - repairWeight));
}
function repairCostFromProduction(production, repairCostMultiplier = 1) {
    return round2(production * repairCostMultiplier);
}
/** −30 % energía diaria; ese coste pasa a reparación semanal (neto/ROI sin cambio) */
function applyEnergyToRepairRebalance(economy) {
    const energyFull = economy.energyCost;
    const repairBonus = round2(energyFull * exports.ENERGY_TO_WEEKLY_REPAIR_TRANSFER * exports.REPAIR_CYCLE_DAYS);
    return {
        ...economy,
        energyCost: roundEnergy(energyFull * exports.ENERGY_COST_PLAYER_FACTOR),
        repairCost: round2(economy.repairCost + repairBonus),
    };
}
/**
 * Trampa de serie: energía = producción × share; reparación semanal compensa (mismo neto/ROI).
 * Quien solo mira electricidad vs producción no ve el coste real en mantenimiento.
 */
function applyEnergyProductionShareTrap(economy, productionShare) {
    const net = netDailyProfitFromEconomy(economy);
    const energyCost = roundEnergy(economy.production * productionShare);
    const repairCost = round2(Math.max(0.01, (economy.production - energyCost - net) * exports.REPAIR_CYCLE_DAYS));
    return { ...economy, energyCost, repairCost };
}
function buildBaseTierEconomy(base, repairCostMultiplier = 1) {
    const production = round2(base.production);
    return applyEnergyToRepairRebalance({
        production,
        energyCost: roundEnergy(base.energyCost),
        repairCost: repairCostFromProduction(production, repairCostMultiplier),
        price: Math.round(base.price),
    });
}
function buildTierFromNetAndRepair(netProfit, energyCost, price, repairCostMultiplier = 1) {
    const production = productionFromNetAndEnergy(netProfit, energyCost, repairCostMultiplier);
    return applyEnergyToRepairRebalance({
        production,
        energyCost: roundEnergy(energyCost),
        repairCost: repairCostFromProduction(production, repairCostMultiplier),
        price: Math.round(price),
    });
}
function tierPrice(basePrice, tierIndex) {
    return Math.round(basePrice * Math.pow(exports.EVOLUTION_COST_MULTIPLIER, tierIndex));
}
function buildEvolvedTierEconomy(previous, repairCostMultiplier = 1) {
    const production = round2(exports.EVOLUTION_PRODUCTION_MULTIPLIER * previous.production);
    const energyFull = roundEnergy((previous.energyCost / exports.ENERGY_COST_PLAYER_FACTOR) * exports.EVOLUTION_PRODUCTION_MULTIPLIER);
    const repairCost = repairCostFromProduction(production, repairCostMultiplier);
    const price = Math.round(previous.price * exports.EVOLUTION_COST_MULTIPLIER);
    return applyEnergyToRepairRebalance({
        production,
        energyCost: energyFull,
        repairCost,
        price,
    });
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
        energyProductionShare: 0.25,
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
    {
        types: ['IronFoundry-V1', 'IronFoundry-V2', 'IronFoundry-V3', 'IronFoundry-V4', 'IronFoundry-V5'],
        energyCost: industrialSeriesEnergyCost(380, exports.INDUSTRIAL_SERIES_BASE_ENERGY.IronFoundry),
        basePrice: 380,
        startLevel: 1,
    },
    {
        types: ['CoreDrill-V1', 'CoreDrill-V2', 'CoreDrill-V3', 'CoreDrill-V4', 'CoreDrill-V5'],
        energyCost: industrialSeriesEnergyCost(420, exports.INDUSTRIAL_SERIES_BASE_ENERGY.CoreDrill),
        basePrice: 420,
        startLevel: 1,
    },
    {
        types: ['FluxReactor-V1', 'FluxReactor-V2', 'FluxReactor-V3', 'FluxReactor-V4', 'FluxReactor-V5'],
        energyCost: industrialSeriesEnergyCost(460, exports.INDUSTRIAL_SERIES_BASE_ENERGY.FluxReactor),
        basePrice: 460,
        startLevel: 1,
        energyFactor: 0.72,
        repairCostMultiplier: 1.42,
    },
    {
        types: ['SteelForge-V1', 'SteelForge-V2', 'SteelForge-V3', 'SteelForge-V4', 'SteelForge-V5'],
        energyCost: industrialSeriesEnergyCost(500, exports.INDUSTRIAL_SERIES_BASE_ENERGY.SteelForge),
        basePrice: 500,
        startLevel: 1,
    },
    {
        types: ['GridMaster-V1', 'GridMaster-V2', 'GridMaster-V3', 'GridMaster-V4', 'GridMaster-V5'],
        energyCost: industrialSeriesEnergyCost(540, exports.INDUSTRIAL_SERIES_BASE_ENERGY.GridMaster),
        basePrice: 540,
        startLevel: 1,
    },
    {
        types: ['MegaHash-V1', 'MegaHash-V2', 'MegaHash-V3', 'MegaHash-V4', 'MegaHash-V5'],
        energyCost: industrialSeriesEnergyCost(580, exports.INDUSTRIAL_SERIES_BASE_ENERGY.MegaHash),
        basePrice: 580,
        startLevel: 1,
    },
];
function buildMachineConfigsFromSeries() {
    const configs = {};
    for (const series of exports.MACHINE_SERIES_BALANCE) {
        let economy = null;
        const repairMult = series.repairCostMultiplier ?? 1;
        const scaledSeriesEnergy = scaleSeriesEnergy(series.energyCost * (series.energyFactor ?? 1));
        const entryEnergy = series.basePrice < exports.ENTRY_ENERGY_REFERENCE_PRICE
            ? entryEnergyFromPrice(series.basePrice, series.energyCost * (series.energyFactor ?? 1))
            : scaledSeriesEnergy;
        series.types.forEach((type, tierIndex) => {
            const price = tierPrice(series.basePrice, tierIndex);
            const energyCost = tierIndex === 0 ? entryEnergy : economy.energyCost;
            if (tierIndex === 0 && (series.explicitTiers?.[0] || series.basePrice > 0)) {
                const netProfit = series.explicitTiers?.[0]?.netProfit ?? entryNetProfitFromPrice(series.basePrice);
                economy = buildTierFromNetAndRepair(netProfit, entryEnergy, price, repairMult);
            }
            else if (tierIndex === 0 && series.base) {
                economy = buildBaseTierEconomy({
                    ...series.base,
                    energyCost,
                    price,
                }, repairMult);
            }
            else if (economy) {
                economy = buildEvolvedTierEconomy(economy, repairMult);
                economy = { ...economy, price };
            }
            else {
                throw new Error(`Series ${type}: sin economía para tier ${tierIndex}`);
            }
            if (series.energyProductionShare != null) {
                economy = applyEnergyProductionShareTrap(economy, series.energyProductionShare);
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