"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BLIZZARD_ENERGY_MULTIPLIER = exports.STORM_PRODUCTION_MULTIPLIER = exports.DISASTER_DURATION_MS = exports.NATURAL_DISASTER_TYPES = void 0;
exports.applyTornadoShieldRestore = applyTornadoShieldRestore;
exports.applyDisasterStartEffects = applyDisasterStartEffects;
exports.clearDisasterFlagsFromAsics = clearDisasterFlagsFromAsics;
exports.getActiveDisasterProductionMultiplier = getActiveDisasterProductionMultiplier;
exports.getActiveDisasterEnergyMultiplier = getActiveDisasterEnergyMultiplier;
exports.applyBlizzardShieldUnfreeze = applyBlizzardShieldUnfreeze;
exports.isNaturalDisasterType = isNaturalDisasterType;
const asicEconomy_1 = require("./asicEconomy");
exports.NATURAL_DISASTER_TYPES = [
    'blizzard',
    'storm',
    'sandstorm',
    'tornado',
];
exports.DISASTER_DURATION_MS = 24 * 60 * 60 * 1000;
exports.STORM_PRODUCTION_MULTIPLIER = 0.5;
exports.BLIZZARD_ENERGY_MULTIPLIER = 2;
const SANDSTORM_DURABILITY_FRACTION = 0.2;
const TORNADO_DURABILITY_MULTIPLIER = 0.7;
function round2(n) {
    return Math.round(n * 100) / 100;
}
function getMaxDurability(asic) {
    return asic.maxDurability ?? asicEconomy_1.DEFAULT_MAX_DURABILITY;
}
function applySandstormOnActivate(asics) {
    for (const a of asics) {
        if (a.status === 'broken' || a.status === 'offline')
            continue;
        const max = getMaxDurability(a);
        a.durability = round2(max * SANDSTORM_DURABILITY_FRACTION);
        if (a.durability < 5)
            a.status = 'maintenance';
    }
}
function applyBlizzardFreeze(asics, now) {
    for (const a of asics) {
        if (a.status === 'active') {
            if (a.offlineSince == null)
                a.offlineSince = now;
            a.status = 'offline';
            a.disasterPaused = true;
        }
    }
}
function applyTornadoDurabilityHit(asics) {
    for (const a of asics) {
        if (a.status === 'broken' || a.status === 'offline')
            continue;
        a.durability = round2(Math.max(0, a.durability * TORNADO_DURABILITY_MULTIPLIER));
        if (a.durability < 5)
            a.status = 'maintenance';
    }
}
const TORNADO_SHIELD_DURABILITY_RESTORE = 0.2;
function applyTornadoShieldRestore(asics) {
    for (const a of asics) {
        if (a.status === 'broken')
            continue;
        const max = getMaxDurability(a);
        a.durability = round2(Math.min(max, a.durability + max * TORNADO_SHIELD_DURABILITY_RESTORE));
        if (a.durability >= 5 && a.status === 'maintenance') {
            a.status = 'active';
        }
    }
}
function applyDisasterStartEffects(type, asics, disaster, now = Date.now()) {
    switch (type) {
        case 'sandstorm':
            applySandstormOnActivate(asics);
            disaster.lastSandstormRepairAt = now;
            break;
        case 'blizzard':
            applyBlizzardFreeze(asics, now);
            disaster.lastBlizzardFreezeAt = now;
            break;
        case 'tornado':
            applyTornadoDurabilityHit(asics);
            disaster.lastTornadoGustAt = now;
            break;
        default:
            break;
    }
}
function clearDisasterFlagsFromAsics(asics) {
    for (const a of asics) {
        if (a.disasterPaused) {
            a.disasterPaused = false;
            if (a.offlineSince != null && a.lastClaim != null) {
                const pausedMs = Date.now() - a.offlineSince;
                a.lastClaim += pausedMs;
                if (a.nextRepairDue != null) {
                    a.nextRepairDue += pausedMs;
                }
                delete a.offlineSince;
            }
        }
    }
}
function getActiveDisasterProductionMultiplier(disaster, now = Date.now(), stormShieldUntil = 0) {
    if (!disaster || now >= disaster.endsAt)
        return 1;
    if (disaster.type === 'storm') {
        if (stormShieldUntil > now)
            return 1;
        if (disaster.countermeasure === 'storm_shelter')
            return 0;
        return exports.STORM_PRODUCTION_MULTIPLIER;
    }
    return 1;
}
function getActiveDisasterEnergyMultiplier(disaster, now = Date.now(), blizzardShieldUntil = 0) {
    if (!disaster || now >= disaster.endsAt)
        return 1;
    if (disaster.type === 'blizzard') {
        if (blizzardShieldUntil > now)
            return 1;
        return exports.BLIZZARD_ENERGY_MULTIPLIER;
    }
    return 1;
}
function applyBlizzardShieldUnfreeze(asics) {
    for (const a of asics) {
        if (!a.disasterPaused)
            continue;
        a.disasterPaused = false;
        if (a.offlineSince != null && a.lastClaim != null) {
            const pausedMs = Date.now() - a.offlineSince;
            a.lastClaim += pausedMs;
            if (a.nextRepairDue != null) {
                a.nextRepairDue += pausedMs;
            }
            delete a.offlineSince;
        }
        if (a.durability >= 5) {
            a.status = 'active';
        }
    }
}
function isNaturalDisasterType(value) {
    return exports.NATURAL_DISASTER_TYPES.includes(value);
}
//# sourceMappingURL=naturalDisasters.js.map