"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getLastEnergyPaid = getLastEnergyPaid;
exports.getEnergyCoveredUntil = getEnergyCoveredUntil;
exports.isMachineMining = isMachineMining;
exports.markOfflinePause = markOfflinePause;
exports.resumeOfflinePause = resumeOfflinePause;
exports.applyEnergyShutdown = applyEnergyShutdown;
exports.canPayEnergy = canPayEnergy;
exports.canReactivateWithEnergy = canReactivateWithEnergy;
exports.selectEnergyPaymentTargets = selectEnergyPaymentTargets;
exports.reactivateAfterEnergyPaid = reactivateAfterEnergyPaid;
exports.applyEnergyPayment = applyEnergyPayment;
exports.hasEnergyForClaim = hasEnergyForClaim;
exports.getPrepaidEnergyDays = getPrepaidEnergyDays;
const ONE_DAY_MS = 24 * 60 * 60 * 1000;
function getLastEnergyPaid(asic) {
    return asic.lastEnergyPaid ?? asic.boughtAt ?? asic.createdAt;
}
function getEnergyCoveredUntil(asic) {
    return getLastEnergyPaid(asic) + ONE_DAY_MS;
}
function isMachineMining(asic) {
    return asic.status === 'active' && !asic.disasterPaused;
}
function markOfflinePause(asic, now = Date.now()) {
    if (asic.status === 'active' && asic.offlineSince == null) {
        asic.offlineSince = now;
    }
}
function resumeOfflinePause(asic, now = Date.now()) {
    if (asic.offlineSince == null || asic.lastClaim == null)
        return;
    const pausedMs = now - asic.offlineSince;
    asic.lastClaim += pausedMs;
    if (asic.nextRepairDue != null) {
        asic.nextRepairDue += pausedMs;
    }
    asic.offlineSince = undefined;
}
function applyEnergyShutdown(asics, now = Date.now()) {
    for (const asic of asics) {
        if (asic.status === 'active' && getEnergyCoveredUntil(asic) <= now) {
            markOfflinePause(asic, now);
            asic.status = 'offline';
        }
    }
}
function canPayEnergy(asic) {
    return asic.status === 'active';
}
function canReactivateWithEnergy(asic) {
    return asic.status === 'offline' && !asic.disasterPaused;
}
function selectEnergyPaymentTargets(asics, asicIds, opts) {
    if (asicIds && asicIds.length > 0) {
        return asics.filter((a) => asicIds.includes(a.id) && (canPayEnergy(a) || canReactivateWithEnergy(a)));
    }
    if (opts?.includeOffline) {
        return asics.filter((a) => canPayEnergy(a) || canReactivateWithEnergy(a));
    }
    return asics.filter((a) => canPayEnergy(a));
}
function reactivateAfterEnergyPaid(asic) {
    if (asic.status !== 'offline')
        return;
    if (asic.disasterPaused)
        return;
    resumeOfflinePause(asic);
    asic.status = asic.durability < 5 ? 'maintenance' : 'active';
}
function applyEnergyPayment(asic, now = Date.now()) {
    asic.lastEnergyPaid = Math.max(now, getEnergyCoveredUntil(asic));
    reactivateAfterEnergyPaid(asic);
}
function hasEnergyForClaim(asic, now = Date.now()) {
    return getEnergyCoveredUntil(asic) > now;
}
function getPrepaidEnergyDays(asic, now = Date.now()) {
    const remaining = getEnergyCoveredUntil(asic) - now;
    if (remaining <= 0)
        return 0;
    return Math.ceil(remaining / ONE_DAY_MS);
}
//# sourceMappingURL=energyCycle.js.map