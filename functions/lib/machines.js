"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getFusionResultConfig = exports.calculateROI = exports.calculateNetDailyProfit = exports.FUSION_BY_BASE = exports.MACHINE_CONFIGS = void 0;
const machineBalance_1 = require("./machineBalance");
Object.defineProperty(exports, "getFusionResultConfig", { enumerable: true, get: function () { return machineBalance_1.getFusionResultConfig; } });
exports.MACHINE_CONFIGS = (0, machineBalance_1.buildMachineConfigsFromSeries)();
exports.FUSION_BY_BASE = {
    'Spark-V1': 'Spark-V2',
    'Spark-V2': 'Spark-V3',
    'Spark-V3': 'Spark-V4',
    'Spark-V4': 'Spark-V5',
    'Andromeda-V0': 'Andromeda-V1',
    'Andromeda-V1': 'Andromeda-V2',
    'Andromeda-V2': 'Andromeda-V3',
    'Andromeda-V3': 'Andromeda-V4',
    'Andromeda-V4': 'Andromeda-V5',
    'Nebula-V1': 'Nebula-V2',
    'Nebula-V2': 'Nebula-V3',
    'Nebula-V3': 'Nebula-V4',
    'Nebula-V4': 'Nebula-V5',
    'TitanGrid-V1': 'TitanGrid-V2',
    'TitanGrid-V2': 'TitanGrid-V3',
    'TitanGrid-V3': 'TitanGrid-V4',
    'TitanGrid-V4': 'TitanGrid-V5',
    'VoidRunner-V1': 'VoidRunner-V2',
    'VoidRunner-V2': 'VoidRunner-V3',
    'VoidRunner-V3': 'VoidRunner-V4',
    'VoidRunner-V4': 'VoidRunner-V5',
    'GenesisPrime-V1': 'GenesisPrime-V2',
    'GenesisPrime-V2': 'GenesisPrime-V3',
    'GenesisPrime-V3': 'GenesisPrime-V4',
    'GenesisPrime-V4': 'GenesisPrime-V5',
    'IronFoundry-V1': 'IronFoundry-V2',
    'IronFoundry-V2': 'IronFoundry-V3',
    'IronFoundry-V3': 'IronFoundry-V4',
    'IronFoundry-V4': 'IronFoundry-V5',
    'CoreDrill-V1': 'CoreDrill-V2',
    'CoreDrill-V2': 'CoreDrill-V3',
    'CoreDrill-V3': 'CoreDrill-V4',
    'CoreDrill-V4': 'CoreDrill-V5',
    'FluxReactor-V1': 'FluxReactor-V2',
    'FluxReactor-V2': 'FluxReactor-V3',
    'FluxReactor-V3': 'FluxReactor-V4',
    'FluxReactor-V4': 'FluxReactor-V5',
    'SteelForge-V1': 'SteelForge-V2',
    'SteelForge-V2': 'SteelForge-V3',
    'SteelForge-V3': 'SteelForge-V4',
    'SteelForge-V4': 'SteelForge-V5',
    'GridMaster-V1': 'GridMaster-V2',
    'GridMaster-V2': 'GridMaster-V3',
    'GridMaster-V3': 'GridMaster-V4',
    'GridMaster-V4': 'GridMaster-V5',
    'MegaHash-V1': 'MegaHash-V2',
    'MegaHash-V2': 'MegaHash-V3',
    'MegaHash-V3': 'MegaHash-V4',
    'MegaHash-V4': 'MegaHash-V5',
    'AntMiner-Alpha': 'Andromeda-V1',
    'WhatsMiner-Beta': 'Nebula-V2',
};
const calculateNetDailyProfit = (machineType) => {
    const config = exports.MACHINE_CONFIGS[machineType];
    if (!config)
        return 0;
    const dailyMaintenanceCost = config.repairCost / machineBalance_1.REPAIR_CYCLE_DAYS;
    return config.production - config.energyCost - dailyMaintenanceCost;
};
exports.calculateNetDailyProfit = calculateNetDailyProfit;
const calculateROI = (machineType) => {
    const netProfit = (0, exports.calculateNetDailyProfit)(machineType);
    const config = exports.MACHINE_CONFIGS[machineType];
    if (!config || netProfit <= 0)
        return 0;
    return Math.ceil(config.price / netProfit);
};
exports.calculateROI = calculateROI;
//# sourceMappingURL=machines.js.map