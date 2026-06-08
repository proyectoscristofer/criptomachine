"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WEAR_PER_CLAIM = exports.DEFAULT_MAX_DURABILITY = exports.REPAIR_MAX_DURABILITY_PENALTY = exports.REPAIR_PROFIT_PENALTY = void 0;
exports.applyClaimWear = applyClaimWear;
exports.baseNetDailyProfit = baseNetDailyProfit;
exports.syncFarmEconomyFromConfig = syncFarmEconomyFromConfig;
exports.syncAsicEconomyFromConfig = syncAsicEconomyFromConfig;
exports.applyRepairPenalties = applyRepairPenalties;
const machineBalance_1 = require("./machineBalance");
const machines_1 = require("./machines");
const energyCycle_1 = require("./energyCycle");
/** Cada reparación reduce la rentabilidad neta un 5 % (acumulativo) */
exports.REPAIR_PROFIT_PENALTY = 0.95;
/** Cada reparación reduce la durabilidad máxima un 5 % (acumulativo) */
exports.REPAIR_MAX_DURABILITY_PENALTY = 0.95;
exports.DEFAULT_MAX_DURABILITY = 100;
exports.WEAR_PER_CLAIM = exports.DEFAULT_MAX_DURABILITY / machineBalance_1.REPAIR_CYCLE_DAYS;
function applyClaimWear(asic) {
    if (!(0, energyCycle_1.isMachineMining)(asic))
        return;
    asic.durability = Math.max(0, asic.durability - exports.WEAR_PER_CLAIM);
    if (asic.durability < 5) {
        asic.status = 'maintenance';
    }
}
function round2(n) {
    return Math.round(n * 100) / 100;
}
function baseNetDailyProfit(type) {
    const cfg = machines_1.MACHINE_CONFIGS[type];
    if (!cfg)
        return 0;
    return cfg.production - cfg.energyCost - cfg.repairCost / machineBalance_1.REPAIR_CYCLE_DAYS;
}
function syncFarmEconomyFromConfig(farm) {
    const asics = farm.asics.map((a) => syncAsicEconomyFromConfig(a));
    const active = asics.filter((a) => a.status === 'active');
    return {
        ...farm,
        asics,
        totalProduction: round2(active.reduce((s, a) => s + a.production, 0)),
        totalEnergyCost: round2(active.reduce((s, a) => s + a.energyCost, 0)),
    };
}
function syncAsicEconomyFromConfig(asic) {
    const cfg = machines_1.MACHINE_CONFIGS[asic.type];
    if (!cfg)
        return asic;
    const mult = asic.profitMultiplier ?? 1;
    const net = round2(baseNetDailyProfit(asic.type) * mult);
    return {
        ...asic,
        energyCost: cfg.energyCost,
        production: round2(net + cfg.energyCost + cfg.repairCost / machineBalance_1.REPAIR_CYCLE_DAYS),
    };
}
function applyRepairPenalties(asic) {
    const maxDurability = round2((asic.maxDurability ?? exports.DEFAULT_MAX_DURABILITY) * exports.REPAIR_MAX_DURABILITY_PENALTY);
    const profitMultiplier = round2((asic.profitMultiplier ?? 1) * exports.REPAIR_PROFIT_PENALTY);
    return syncAsicEconomyFromConfig({
        ...asic,
        maxDurability,
        durability: maxDurability,
        profitMultiplier,
    });
}
//# sourceMappingURL=asicEconomy.js.map