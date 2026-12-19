"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.openSurpriseBox = exports.storeMachineInInventory = exports.deployMachineFromInventory = void 0;
exports.createAsicFromConfig = createAsicFromConfig;
exports.assertMachineNotListed = assertMachineNotListed;
exports.pauseAsicForInventory = pauseAsicForInventory;
exports.resumeAsicFromInventory = resumeAsicFromInventory;
exports.addMachineToFarmOrInventory = addMachineToFarmOrInventory;
exports.addUnopenedBoxesToInventory = addUnopenedBoxesToInventory;
const logger_1 = require("firebase-functions/logger");
const callable_1 = require("./callable");
const security_1 = require("./security");
const farmSlots_1 = require("./config/farmSlots");
const farmSlots_2 = require("./farmSlots");
const firebaseAdmin_1 = require("./firebaseAdmin");
const machines_1 = require("./machines");
const machineBalance_1 = require("./machineBalance");
const farmJobs_1 = require("./farmJobs");
const energyCycle_1 = require("./energyCycle");
const surpriseBoxes_1 = require("./surpriseBoxes");
const LISTINGS = 'marketplace_listings';
function createAsicFromConfig(machineType, machineConfig, asicId) {
    const now = Date.now();
    return {
        id: asicId ?? `${machineType}-${now}`,
        type: machineType,
        level: machineConfig.level ?? 1,
        status: 'active',
        durability: 100,
        maxDurability: 100,
        energyCost: machineConfig.energyCost,
        production: machineConfig.production,
        lastClaim: now,
        lastEnergyPaid: now,
        profitMultiplier: 1,
        createdAt: now,
        boughtAt: now,
        nextRepairDue: now + machineBalance_1.REPAIR_CYCLE_MS,
    };
}
async function assertMachineNotListed(transaction, uid, asicId) {
    const listingQuery = firebaseAdmin_1.db.collection(LISTINGS).where('sellerId', '==', uid);
    const listingSnap = await transaction.get(listingQuery);
    for (const doc of listingSnap.docs) {
        const listing = doc.data();
        if (listing.asic?.id === asicId) {
            throw new callable_1.HttpsError('failed-precondition', 'Cancela el anuncio del marketplace antes de mover esta máquina');
        }
    }
}
async function assertNoActiveFarmJob(transaction, uid) {
    const assignmentRef = firebaseAdmin_1.db.collection(farmJobs_1.FARM_JOB_ASSIGNMENTS).doc(uid);
    const assignmentSnap = await transaction.get(assignmentRef);
    if (assignmentSnap.exists) {
        const data = assignmentSnap.data();
        if (data.active) {
            throw new callable_1.HttpsError('failed-precondition', 'No puedes guardar máquinas mientras un trabajador opera tu granja');
        }
    }
}
function emptyInventory(uid) {
    return {
        uid,
        machines: [],
        unopenedBoxes: {},
        updatedAt: Date.now(),
    };
}
function getEnergyPaidBase(asic) {
    return asic.lastEnergyPaid ?? asic.boughtAt ?? asic.createdAt;
}
function pauseAsicForInventory(asic, now = Date.now()) {
    const paused = { ...asic, inventoryPaused: true };
    if (paused.offlineSince == null) {
        paused.offlineSince = now;
    }
    if (paused.status === 'active' && !paused.disasterPaused) {
        paused.status = 'offline';
    }
    return paused;
}
function shiftAsicTimersAfterInventory(asic, now) {
    if (asic.offlineSince == null)
        return;
    const pausedMs = now - asic.offlineSince;
    if (pausedMs <= 0) {
        delete asic.offlineSince;
        return;
    }
    if (asic.lastClaim != null)
        asic.lastClaim += pausedMs;
    if (asic.nextRepairDue != null)
        asic.nextRepairDue += pausedMs;
    asic.lastEnergyPaid = getEnergyPaidBase(asic) + pausedMs;
    delete asic.offlineSince;
}
function resumeAsicFromInventory(asic, now = Date.now()) {
    const resumed = { ...asic };
    delete resumed.inventoryPaused;
    shiftAsicTimersAfterInventory(resumed, now);
    if (resumed.disasterPaused)
        return resumed;
    if (resumed.status === 'offline' && (0, energyCycle_1.getEnergyCoveredUntil)(resumed) > now) {
        resumed.status = resumed.durability < 5 ? 'maintenance' : 'active';
    }
    return resumed;
}
async function addMachineToFarmOrInventory(transaction, uid, asic, user) {
    const farmRef = firebaseAdmin_1.db.collection('farms').doc(uid);
    const inventoryRef = firebaseAdmin_1.db.collection('inventory').doc(uid);
    const [farmSnap, inventorySnap] = await Promise.all([
        transaction.get(farmRef),
        transaction.get(inventoryRef),
    ]);
    const farmData = farmSnap.exists ? farmSnap.data() : null;
    const machineCount = farmData?.asics.length ?? 0;
    const now = Date.now();
    if ((0, farmSlots_1.canAddMachineToFarm)(machineCount, user.farmExtraSlots)) {
        const updatedAsics = farmData ? [...farmData.asics, asic] : [asic];
        (0, security_1.assertFarmIntegrity)(updatedAsics, machines_1.MACHINE_CONFIGS);
        const totals = (0, security_1.recalcFarmTotalsFromAsics)(updatedAsics);
        if (farmSnap.exists && farmData) {
            transaction.update(farmRef, {
                asics: updatedAsics,
                ...totals,
                updatedAt: now,
            });
        }
        else {
            transaction.set(farmRef, {
                uid,
                asics: updatedAsics,
                ...totals,
                createdAt: now,
                updatedAt: now,
            });
        }
        return { destination: 'farm', asicId: asic.id };
    }
    const inventory = inventorySnap.exists
        ? inventorySnap.data()
        : emptyInventory(uid);
    const machines = [...(inventory.machines ?? []), pauseAsicForInventory(asic, now)];
    if (inventorySnap.exists) {
        transaction.update(inventoryRef, { machines, updatedAt: now });
    }
    else {
        transaction.set(inventoryRef, {
            uid,
            machines,
            unopenedBoxes: inventory.unopenedBoxes ?? {},
            updatedAt: now,
        });
    }
    return { destination: 'inventory', asicId: asic.id };
}
async function addUnopenedBoxesToInventory(transaction, uid, line, quantity) {
    const inventoryRef = firebaseAdmin_1.db.collection('inventory').doc(uid);
    const inventorySnap = await transaction.get(inventoryRef);
    const now = Date.now();
    const inventory = inventorySnap.exists
        ? inventorySnap.data()
        : emptyInventory(uid);
    const unopenedBoxes = { ...(inventory.unopenedBoxes ?? {}) };
    unopenedBoxes[line] = (unopenedBoxes[line] ?? 0) + quantity;
    if (inventorySnap.exists) {
        transaction.update(inventoryRef, { unopenedBoxes, updatedAt: now });
    }
    else {
        transaction.set(inventoryRef, {
            uid,
            machines: inventory.machines ?? [],
            unopenedBoxes,
            updatedAt: now,
        });
    }
}
exports.deployMachineFromInventory = (0, callable_1.economyOnCall)('deployMachineFromInventory', async (data, auth) => {
    if (!auth) {
        throw new callable_1.HttpsError('unauthenticated', 'Must be authenticated');
    }
    const uid = auth.uid;
    const asicId = String(data?.asicId ?? '').trim();
    if (!asicId) {
        throw new callable_1.HttpsError('invalid-argument', 'asicId required');
    }
    const result = await firebaseAdmin_1.db.runTransaction(async (transaction) => {
        const userRef = firebaseAdmin_1.db.collection('users').doc(uid);
        const farmRef = firebaseAdmin_1.db.collection('farms').doc(uid);
        const inventoryRef = firebaseAdmin_1.db.collection('inventory').doc(uid);
        const [userSnap, farmSnap, inventorySnap] = await Promise.all([
            transaction.get(userRef),
            transaction.get(farmRef),
            transaction.get(inventoryRef),
        ]);
        if (!userSnap.exists) {
            throw new callable_1.HttpsError('not-found', 'User not found');
        }
        if (!inventorySnap.exists) {
            throw new callable_1.HttpsError('not-found', 'Inventario vacío');
        }
        const user = userSnap.data();
        const farm = farmSnap.exists ? farmSnap.data() : null;
        const inventory = inventorySnap.data();
        const machineCount = farm?.asics.length ?? 0;
        (0, farmSlots_2.assertFarmHasSlotForMachine)(machineCount, user);
        const idx = (inventory.machines ?? []).findIndex((m) => m.id === asicId);
        if (idx < 0) {
            throw new callable_1.HttpsError('not-found', 'Máquina no encontrada en inventario');
        }
        const now = Date.now();
        const [asic] = inventory.machines.splice(idx, 1);
        const resumed = resumeAsicFromInventory(asic, now);
        const updatedFarmAsics = farm ? [...farm.asics, resumed] : [resumed];
        (0, security_1.assertFarmIntegrity)(updatedFarmAsics, machines_1.MACHINE_CONFIGS);
        const totals = (0, security_1.recalcFarmTotalsFromAsics)(updatedFarmAsics);
        transaction.update(inventoryRef, {
            machines: inventory.machines,
            updatedAt: now,
        });
        if (farmSnap.exists && farm) {
            transaction.update(farmRef, {
                asics: updatedFarmAsics,
                ...totals,
                updatedAt: now,
            });
        }
        else {
            transaction.set(farmRef, {
                uid,
                asics: updatedFarmAsics,
                ...totals,
                createdAt: now,
                updatedAt: now,
            });
        }
        return {
            success: true,
            message: 'Máquina instalada en la granja',
            data: { asicId, destination: 'farm', machineType: asic.type },
        };
    });
    logger_1.logger.info('deployMachineFromInventory', { uid, asicId });
    return result;
});
exports.storeMachineInInventory = (0, callable_1.economyOnCall)('storeMachineInInventory', async (data, auth) => {
    if (!auth) {
        throw new callable_1.HttpsError('unauthenticated', 'Must be authenticated');
    }
    const uid = auth.uid;
    const asicId = String(data?.asicId ?? '').trim();
    if (!asicId) {
        throw new callable_1.HttpsError('invalid-argument', 'asicId required');
    }
    const result = await firebaseAdmin_1.db.runTransaction(async (transaction) => {
        const farmRef = firebaseAdmin_1.db.collection('farms').doc(uid);
        const inventoryRef = firebaseAdmin_1.db.collection('inventory').doc(uid);
        const [farmSnap, inventorySnap] = await Promise.all([
            transaction.get(farmRef),
            transaction.get(inventoryRef),
        ]);
        if (!farmSnap.exists) {
            throw new callable_1.HttpsError('not-found', 'Farm not found');
        }
        await assertMachineNotListed(transaction, uid, asicId);
        await assertNoActiveFarmJob(transaction, uid);
        const farm = farmSnap.data();
        const idx = farm.asics.findIndex((m) => m.id === asicId);
        if (idx < 0) {
            throw new callable_1.HttpsError('not-found', 'ASIC not found');
        }
        const asic = farm.asics[idx];
        if (asic.disasterPaused) {
            throw new callable_1.HttpsError('failed-precondition', 'Reanuda la máquina antes de guardarla en inventario');
        }
        const updatedFarmAsics = farm.asics.filter((m) => m.id !== asicId);
        const totals = (0, security_1.recalcFarmTotalsFromAsics)(updatedFarmAsics);
        const now = Date.now();
        const inventory = inventorySnap.exists
            ? inventorySnap.data()
            : emptyInventory(uid);
        const machines = [...(inventory.machines ?? []), pauseAsicForInventory(asic, now)];
        transaction.update(farmRef, {
            asics: updatedFarmAsics,
            ...totals,
            updatedAt: now,
        });
        if (inventorySnap.exists) {
            transaction.update(inventoryRef, { machines, updatedAt: now });
        }
        else {
            transaction.set(inventoryRef, {
                uid,
                machines,
                unopenedBoxes: inventory.unopenedBoxes ?? {},
                updatedAt: now,
            });
        }
        return {
            success: true,
            message: 'Máquina guardada en inventario',
            data: { asicId, destination: 'inventory', machineType: asic.type },
        };
    });
    logger_1.logger.info('storeMachineInInventory', { uid, asicId });
    return result;
});
exports.openSurpriseBox = (0, callable_1.economyOnCall)('openSurpriseBox', async (data, auth) => {
    try {
        if (!auth) {
            throw new callable_1.HttpsError('unauthenticated', 'Must be authenticated');
        }
        const uid = auth.uid;
        const line = (0, surpriseBoxes_1.parseSurpriseBoxLine)(data?.line);
        if (!line) {
            throw new callable_1.HttpsError('invalid-argument', 'Box not available');
        }
        const qty = Math.floor(Number(data?.quantity ?? 1));
        if (!surpriseBoxes_1.BOX_BULK_QUANTITIES.includes(qty)) {
            throw new callable_1.HttpsError('invalid-argument', 'Invalid quantity (1, 3, 5 or 10)');
        }
        const openResult = await firebaseAdmin_1.db.runTransaction(async (transaction) => {
            const userRef = firebaseAdmin_1.db.collection('users').doc(uid);
            const inventoryRef = firebaseAdmin_1.db.collection('inventory').doc(uid);
            const [userSnap, inventorySnap] = await Promise.all([
                transaction.get(userRef),
                transaction.get(inventoryRef),
            ]);
            if (!userSnap.exists) {
                throw new callable_1.HttpsError('not-found', 'User not found');
            }
            if (!inventorySnap.exists) {
                throw new callable_1.HttpsError('failed-precondition', 'No tienes cajas de esta línea');
            }
            const userData = userSnap.data();
            const inventory = inventorySnap.data();
            const available = inventory.unopenedBoxes?.[line] ?? 0;
            if (available < qty) {
                throw new callable_1.HttpsError('failed-precondition', `Solo tienes ${available} caja(s) de esta línea`);
            }
            const fragments = { ...(userData.fragments ?? {}) };
            const rolls = [];
            for (let i = 0; i < qty; i++) {
                const boxRolls = (0, surpriseBoxes_1.rollSurpriseBox)(line);
                rolls.push(...boxRolls);
                for (const roll of boxRolls) {
                    fragments[roll.fragmentId] = (fragments[roll.fragmentId] ?? 0) + 1;
                }
            }
            const unopenedBoxes = { ...(inventory.unopenedBoxes ?? {}) };
            const remaining = available - qty;
            if (remaining > 0) {
                unopenedBoxes[line] = remaining;
            }
            else {
                delete unopenedBoxes[line];
            }
            const now = Date.now();
            transaction.update(inventoryRef, { unopenedBoxes, updatedAt: now });
            transaction.update(userRef, {
                fragments,
                updatedAt: now,
            });
            return {
                success: true,
                message: `Opened ${qty} box(es): ${(0, surpriseBoxes_1.formatBoxRollSummary)(rolls)}`,
                data: {
                    rolls,
                    quantity: qty,
                    line,
                    fragments,
                    unopenedBoxes,
                },
            };
        });
        logger_1.logger.info('openSurpriseBox completed', { uid, line, quantity: qty });
        return openResult;
    }
    catch (error) {
        logger_1.logger.error('openSurpriseBox error:', error);
        if (error instanceof callable_1.HttpsError)
            throw error;
        throw new callable_1.HttpsError('internal', error instanceof Error ? error.message : 'Could not open box');
    }
});
//# sourceMappingURL=inventory.js.map