"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isRepairDue = isRepairDue;
exports.computeFarmPendingActions = computeFarmPendingActions;
exports.estimateClaimableRewards = estimateClaimableRewards;
exports.claimBotRewards = claimBotRewards;
exports.payBotEnergy = payBotEnergy;
exports.runFarmAutomationActions = runFarmAutomationActions;
const security_1 = require("./security");
const asicEconomy_1 = require("./asicEconomy");
const energyCycle_1 = require("./energyCycle");
const energyCoupons_1 = require("./energyCoupons");
const metaBot_1 = require("./config/metaBot");
const machines_1 = require("./machines");
const machineBalance_1 = require("./machineBalance");
/** Criterio de reparación compartido con runFarmJobTurn/runFarmJobAction */
function isRepairDue(asic, now) {
    return ((asic.nextRepairDue != null && asic.nextRepairDue <= now) ||
        asic.status === 'broken' ||
        asic.status === 'maintenance' ||
        asic.durability < 5);
}
/** Qué acciones necesita la granja ahora mismo y cuándo vence la siguiente */
function computeFarmPendingActions(asics, now) {
    const payEnergy = (0, energyCycle_1.selectEnergyPaymentTargets)(asics, undefined, { includeOffline: true }).some((asic) => (0, energyCycle_1.getEnergyCoveredUntil)(asic) <= now);
    const claimRewards = estimateClaimableRewards(asics, now) > 0;
    const repair = asics.some((asic) => isRepairDue(asic, now));
    const deadlines = [];
    for (const asic of asics) {
        if (asic.disasterPaused)
            continue;
        if (asic.status === 'active' || asic.status === 'offline') {
            const energyDue = (0, energyCycle_1.getEnergyCoveredUntil)(asic);
            if (energyDue > now)
                deadlines.push(energyDue);
            const claimDue = asic.lastClaim + metaBot_1.ONE_DAY_MS;
            if (claimDue > now)
                deadlines.push(claimDue);
        }
        if (asic.nextRepairDue != null && asic.nextRepairDue > now) {
            deadlines.push(asic.nextRepairDue);
        }
    }
    return {
        payEnergy,
        claimRewards,
        repair,
        nextActionAt: deadlines.length > 0 ? Math.min(...deadlines) : null,
    };
}
function recalcFarmTotalsFromAsics(asics) {
    const active = asics.filter((a) => a.status === 'active');
    return {
        totalProduction: (0, security_1.round2)(active.reduce((s, a) => s + a.production, 0)),
        totalEnergyCost: (0, security_1.round2)(active.reduce((s, a) => s + a.energyCost, 0)),
    };
}
function sortMachinesForAutomation(asics) {
    return [...asics].sort((a, b) => (a.boughtAt ?? a.createdAt) - (b.boughtAt ?? b.createdAt) || a.id.localeCompare(b.id));
}
function machineNeedsEnergy(asic, now) {
    if (asic.disasterPaused)
        return false;
    if ((0, energyCycle_1.getEnergyCoveredUntil)(asic) > now)
        return false;
    return (0, energyCycle_1.canPayEnergy)(asic) || (0, energyCycle_1.canReactivateWithEnergy)(asic);
}
function canClaimMachine(asic, now) {
    return (asic.status === 'active' &&
        !asic.disasterPaused &&
        now - asic.lastClaim >= metaBot_1.ONE_DAY_MS &&
        (0, energyCycle_1.hasEnergyForClaim)(asic, now));
}
function estimateClaimableRewards(asics, now) {
    return (0, security_1.round2)(asics.reduce((sum, asic) => {
        const timeSinceLastClaim = now - asic.lastClaim;
        if (asic.status === 'active' &&
            !asic.disasterPaused &&
            timeSinceLastClaim >= metaBot_1.ONE_DAY_MS &&
            (0, energyCycle_1.hasEnergyForClaim)(asic, now)) {
            return sum + asic.production;
        }
        return sum;
    }, 0));
}
function claimBotRewards(asics, now) {
    let rewardsClaimed = 0;
    const updated = asics.map((asic) => {
        const timeSinceLastClaim = now - asic.lastClaim;
        const energyPaidForClaim = (0, energyCycle_1.hasEnergyForClaim)(asic, now);
        if (asic.status === 'active' &&
            !asic.disasterPaused &&
            timeSinceLastClaim >= metaBot_1.ONE_DAY_MS &&
            energyPaidForClaim) {
            rewardsClaimed = (0, security_1.round2)(rewardsClaimed + asic.production);
            const next = { ...asic, lastClaim: now };
            (0, asicEconomy_1.applyClaimWear)(next);
            return next;
        }
        return asic;
    });
    return { asics: updated, rewardsClaimed };
}
function payBotEnergy(asics, balance, coupons, now) {
    const energyTargets = (0, energyCycle_1.selectEnergyPaymentTargets)(asics, undefined, { includeOffline: true });
    if (energyTargets.length === 0) {
        return {
            asics,
            balance,
            coupons,
            energyCost: 0,
            energyPaidCount: 0,
            couponsUsed: 0,
            ok: true,
        };
    }
    const energyCost = (0, security_1.round2)(energyTargets.reduce((sum, asic) => sum + asic.energyCost, 0));
    const payment = (0, energyCoupons_1.splitFarmEnergyPayment)(energyCost, balance, coupons, true, undefined);
    if ('error' in payment) {
        return {
            asics,
            balance,
            coupons,
            energyCost,
            energyPaidCount: 0,
            couponsUsed: 0,
            ok: false,
        };
    }
    const { couponsUsed, balanceDeduction } = payment;
    const targetIds = new Set(energyTargets.map((asic) => asic.id));
    const updatedAsics = asics.map((asic) => {
        if (!targetIds.has(asic.id))
            return asic;
        const next = { ...asic };
        (0, energyCycle_1.applyEnergyPayment)(next, now);
        return next;
    });
    return {
        asics: updatedAsics,
        balance: (0, security_1.round2)(balance - balanceDeduction),
        coupons: coupons - couponsUsed,
        energyCost,
        energyPaidCount: energyTargets.length,
        couponsUsed,
        ok: true,
    };
}
/**
 * Procesa la granja máquina por máquina: reparar (si toca) → pagar luz → cobrar recompensa.
 * Así el saldo de una máquina puede financiar la siguiente.
 * `chargeServiceFee`: MetaBot cobra 5% al final si hubo claims y hay saldo; trabajadores no.
 */
function runFarmAutomationActions(userData, farmData, now, options) {
    const farm = (0, asicEconomy_1.syncFarmEconomyFromConfig)(farmData);
    (0, energyCycle_1.applyEnergyShutdown)(farm.asics, now);
    let balance = userData.balance;
    let coupons = userData.coupons;
    let energyPaid = 0;
    let energyCost = 0;
    let couponsUsedTotal = 0;
    let rewardsClaimed = 0;
    let repaired = 0;
    let repairCostTotal = 0;
    for (const ordered of sortMachinesForAutomation(farm.asics)) {
        const idx = farm.asics.findIndex((a) => a.id === ordered.id);
        if (idx < 0)
            continue;
        let asic = farm.asics[idx];
        if (isRepairDue(asic, now)) {
            const cfg = machines_1.MACHINE_CONFIGS[asic.type];
            if (cfg && balance >= cfg.repairCost) {
                balance = (0, security_1.round2)(balance - cfg.repairCost);
                repairCostTotal = (0, security_1.round2)(repairCostTotal + cfg.repairCost);
                repaired += 1;
                asic = (0, asicEconomy_1.applyRepairPenalties)({
                    ...asic,
                    status: 'active',
                    nextRepairDue: now + machineBalance_1.REPAIR_CYCLE_MS,
                });
                farm.asics[idx] = asic;
                (0, energyCycle_1.applyEnergyShutdown)(farm.asics, now);
                asic = farm.asics[idx];
            }
        }
        if (asic.disasterPaused)
            continue;
        if (machineNeedsEnergy(asic, now)) {
            const cost = (0, security_1.round2)(asic.energyCost);
            if (balance >= cost) {
                balance = (0, security_1.round2)(balance - cost);
                energyCost = (0, security_1.round2)(energyCost + cost);
                energyPaid += 1;
                const next = { ...asic };
                (0, energyCycle_1.applyEnergyPayment)(next, now);
                farm.asics[idx] = next;
                asic = next;
            }
        }
        if (canClaimMachine(asic, now)) {
            const reward = (0, security_1.round2)(asic.production);
            rewardsClaimed = (0, security_1.round2)(rewardsClaimed + reward);
            balance = (0, security_1.round2)(balance + reward);
            const next = { ...asic, lastClaim: now };
            (0, asicEconomy_1.applyClaimWear)(next);
            farm.asics[idx] = next;
        }
    }
    (0, energyCycle_1.applyEnergyShutdown)(farm.asics, now);
    const totals = recalcFarmTotalsFromAsics(farm.asics);
    farm.totalProduction = totals.totalProduction;
    farm.totalEnergyCost = totals.totalEnergyCost;
    farm.updatedAt = now;
    const didAnything = energyPaid > 0 || rewardsClaimed > 0 || repaired > 0;
    if (!didAnything) {
        return {
            user: userData,
            farm,
            summary: { skipped: true, skipReason: 'nothing_to_claim', cooldownAdvanced: false },
        };
    }
    let serviceFee = 0;
    if (options.chargeServiceFee && rewardsClaimed > 0) {
        const fee = (0, metaBot_1.calcMetaBotDailyFee)(farm.totalProduction);
        if (fee > 0 && balance >= fee) {
            serviceFee = fee;
            balance = (0, security_1.round2)(balance - serviceFee);
        }
    }
    (0, security_1.assertBalance)(balance);
    return {
        user: {
            ...userData,
            balance,
            coupons,
            metaBotLastRunAt: now,
            updatedAt: now,
        },
        farm,
        summary: {
            skipped: false,
            serviceFee,
            rewardsClaimed,
            energyPaid,
            energyCost,
            couponsUsed: couponsUsedTotal,
            repaired,
            repairCostTotal,
            cooldownAdvanced: true,
        },
    };
}
//# sourceMappingURL=farmAutomation.js.map