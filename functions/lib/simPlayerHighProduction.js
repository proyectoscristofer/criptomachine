"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.HIGH_PRODUCTION_MACHINE_PRESETS = exports.DAILY_HIGH_PRODUCTION_BOT_MAX = exports.DAILY_HIGH_PRODUCTION_BOT_MIN = exports.HIGH_PRODUCTION_DAILY_MAX = exports.HIGH_PRODUCTION_DAILY_MIN = void 0;
exports.pickHighProductionMachinePreset = pickHighProductionMachinePreset;
const machines_1 = require("./machines");
exports.HIGH_PRODUCTION_DAILY_MIN = 80;
exports.HIGH_PRODUCTION_DAILY_MAX = 200;
/** Bots de alta rentabilidad creados automáticamente cada día (cantidad aleatoria en el rango). */
exports.DAILY_HIGH_PRODUCTION_BOT_MIN = 50;
exports.DAILY_HIGH_PRODUCTION_BOT_MAX = 200;
exports.HIGH_PRODUCTION_MACHINE_PRESETS = [
    ['Andromeda-V5'],
    ['Nebula-V5'],
    ['TitanGrid-V4'],
    ['TitanGrid-V5'],
    ['VoidRunner-V4'],
    ['GenesisPrime-V3', 'Spark-V3'],
    ['Andromeda-V4', 'Nebula-V3'],
    ['TitanGrid-V3', 'VoidRunner-V3'],
    ['GenesisPrime-V2', 'GenesisPrime-V3'],
    ['VoidRunner-V3', 'Nebula-V4'],
    ['Spark-V5', 'Andromeda-V4', 'Nebula-V2'],
    ['TitanGrid-V2', 'TitanGrid-V3', 'Nebula-V3'],
    ['Andromeda-V3', 'Andromeda-V4', 'Nebula-V2'],
    ['VoidRunner-V2', 'VoidRunner-V3', 'GenesisPrime-V1'],
    ['Nebula-V4', 'Nebula-V3', 'Andromeda-V3'],
    ['GenesisPrime-V1', 'GenesisPrime-V2', 'TitanGrid-V3'],
    ['TitanGrid-V3', 'Nebula-V4', 'Spark-V5'],
    ['Andromeda-V4', 'TitanGrid-V2', 'Nebula-V2'],
    ['VoidRunner-V3', 'GenesisPrime-V2'],
    ['Nebula-V5', 'Spark-V4'],
];
function pickHighProductionMachinePreset() {
    const preset = exports.HIGH_PRODUCTION_MACHINE_PRESETS[Math.floor(Math.random() * exports.HIGH_PRODUCTION_MACHINE_PRESETS.length)];
    return preset.filter((type) => machines_1.MACHINE_CONFIGS[type]);
}
//# sourceMappingURL=simPlayerHighProduction.js.map