"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.useSandstormShield = exports.useBlizzardShield = exports.useTornadoShield = exports.useStormShield = exports.buyShopExtra = void 0;
const callable_1 = require("./callable");
const security_1 = require("./security");
const firebaseAdmin_1 = require("./firebaseAdmin");
const naturalDisasters_1 = require("./naturalDisasters");
function recalcFarmTotalsFromAsics(asics) {
    const active = asics.filter((a) => a.status === 'active');
    return {
        totalProduction: (0, security_1.round2)(active.reduce((s, a) => s + a.production, 0)),
        totalEnergyCost: (0, security_1.round2)(active.reduce((s, a) => s + a.energyCost, 0)),
    };
}
const VALID_EXTRAS = new Set([
    'storm_shield',
    'tornado_shield',
    'blizzard_shield',
    'sandstorm_shield',
]);
const SHOP_EXTRA_PRICES = {
    storm_shield: 50,
    tornado_shield: 50,
    blizzard_shield: 50,
    sandstorm_shield: 50,
};
function parseShopExtraId(raw) {
    if (typeof raw !== 'string')
        return null;
    const id = raw.trim();
    return VALID_EXTRAS.has(id) ? id : null;
}
function getConsumables(data) {
    return { ...(data?.consumables ?? {}) };
}
exports.buyShopExtra = (0, callable_1.economyOnCall)('buyShopExtra', async (data, auth) => {
    if (!auth) {
        throw new callable_1.HttpsError('unauthenticated', 'Must be authenticated');
    }
    const itemId = parseShopExtraId(data?.itemId);
    if (!itemId) {
        throw new callable_1.HttpsError('invalid-argument', 'Invalid shop extra');
    }
    const price = SHOP_EXTRA_PRICES[itemId];
    const uid = auth.uid;
    const result = await firebaseAdmin_1.db.runTransaction(async (transaction) => {
        const userRef = firebaseAdmin_1.db.collection('users').doc(uid);
        const inventoryRef = firebaseAdmin_1.db.collection('inventory').doc(uid);
        const userSnap = await transaction.get(userRef);
        const inventorySnap = await transaction.get(inventoryRef);
        if (!userSnap.exists) {
            throw new callable_1.HttpsError('not-found', 'User not found');
        }
        const userData = userSnap.data();
        (0, security_1.assertBalance)(userData.balance);
        if (userData.balance < price) {
            throw new callable_1.HttpsError('failed-precondition', 'Insufficient balance');
        }
        const newBalance = (0, security_1.round2)(userData.balance - price);
        (0, security_1.assertBalance)(newBalance);
        const now = Date.now();
        const consumables = getConsumables(inventorySnap.data());
        consumables[itemId] = (consumables[itemId] ?? 0) + 1;
        if (inventorySnap.exists) {
            transaction.update(inventoryRef, { consumables, updatedAt: now });
        }
        else {
            transaction.set(inventoryRef, {
                uid,
                machines: [],
                unopenedBoxes: {},
                consumables,
                updatedAt: now,
            });
        }
        transaction.update(userRef, { balance: newBalance, updatedAt: now });
        return {
            success: true,
            message: 'Extra item purchased',
            data: {
                itemId,
                price,
                newBalance,
                owned: consumables[itemId] ?? 0,
            },
        };
    });
    return result;
});
exports.useStormShield = (0, callable_1.economyOnCall)('useStormShield', async (_data, auth) => {
    if (!auth) {
        throw new callable_1.HttpsError('unauthenticated', 'Must be authenticated');
    }
    const uid = auth.uid;
    const now = Date.now();
    const result = await firebaseAdmin_1.db.runTransaction(async (transaction) => {
        const userRef = firebaseAdmin_1.db.collection('users').doc(uid);
        const inventoryRef = firebaseAdmin_1.db.collection('inventory').doc(uid);
        const disasterRef = firebaseAdmin_1.db.collection('config').doc('naturalDisaster');
        const [userSnap, inventorySnap, disasterSnap] = await Promise.all([
            transaction.get(userRef),
            transaction.get(inventoryRef),
            transaction.get(disasterRef),
        ]);
        if (!userSnap.exists) {
            throw new callable_1.HttpsError('not-found', 'User not found');
        }
        if (!inventorySnap.exists) {
            throw new callable_1.HttpsError('failed-precondition', 'No storm shield in inventory');
        }
        const disaster = disasterSnap.exists
            ? disasterSnap.data()
            : null;
        if (!disaster || now >= disaster.endsAt || disaster.type !== 'storm') {
            throw new callable_1.HttpsError('failed-precondition', 'No active electrical storm');
        }
        const userData = userSnap.data();
        if ((userData.stormShieldUntil ?? 0) > now) {
            throw new callable_1.HttpsError('failed-precondition', 'Storm shield already active');
        }
        const consumables = getConsumables(inventorySnap.data());
        const owned = consumables.storm_shield ?? 0;
        if (owned <= 0) {
            throw new callable_1.HttpsError('failed-precondition', 'No storm shield in inventory');
        }
        consumables.storm_shield = owned - 1;
        if (consumables.storm_shield <= 0) {
            delete consumables.storm_shield;
        }
        transaction.update(inventoryRef, { consumables, updatedAt: now });
        transaction.update(userRef, {
            stormShieldUntil: disaster.endsAt,
            updatedAt: now,
        });
        return {
            success: true,
            message: 'Storm shield activated',
            data: {
                stormShieldUntil: disaster.endsAt,
                remaining: consumables.storm_shield ?? 0,
            },
        };
    });
    return result;
});
exports.useTornadoShield = (0, callable_1.economyOnCall)('useTornadoShield', async (_data, auth) => {
    if (!auth) {
        throw new callable_1.HttpsError('unauthenticated', 'Must be authenticated');
    }
    const uid = auth.uid;
    const now = Date.now();
    const result = await firebaseAdmin_1.db.runTransaction(async (transaction) => {
        const userRef = firebaseAdmin_1.db.collection('users').doc(uid);
        const inventoryRef = firebaseAdmin_1.db.collection('inventory').doc(uid);
        const farmRef = firebaseAdmin_1.db.collection('farms').doc(uid);
        const disasterRef = firebaseAdmin_1.db.collection('config').doc('naturalDisaster');
        const [userSnap, inventorySnap, farmSnap, disasterSnap] = await Promise.all([
            transaction.get(userRef),
            transaction.get(inventoryRef),
            transaction.get(farmRef),
            transaction.get(disasterRef),
        ]);
        if (!userSnap.exists) {
            throw new callable_1.HttpsError('not-found', 'User not found');
        }
        if (!inventorySnap.exists) {
            throw new callable_1.HttpsError('failed-precondition', 'No structural reinforcement in inventory');
        }
        if (!farmSnap.exists) {
            throw new callable_1.HttpsError('not-found', 'Farm not found');
        }
        const disaster = disasterSnap.exists
            ? disasterSnap.data()
            : null;
        if (!disaster || now >= disaster.endsAt || disaster.type !== 'tornado') {
            throw new callable_1.HttpsError('failed-precondition', 'No active tornado');
        }
        const userData = userSnap.data();
        if ((userData.tornadoShieldUntil ?? 0) > now) {
            throw new callable_1.HttpsError('failed-precondition', 'Structural reinforcement already active');
        }
        const consumables = getConsumables(inventorySnap.data());
        const owned = consumables.tornado_shield ?? 0;
        if (owned <= 0) {
            throw new callable_1.HttpsError('failed-precondition', 'No structural reinforcement in inventory');
        }
        consumables.tornado_shield = owned - 1;
        if (consumables.tornado_shield <= 0) {
            delete consumables.tornado_shield;
        }
        const farmData = farmSnap.data();
        const asics = farmData.asics.map((a) => ({ ...a }));
        (0, naturalDisasters_1.applyTornadoShieldRestore)(asics);
        const totals = recalcFarmTotalsFromAsics(asics);
        transaction.update(inventoryRef, { consumables, updatedAt: now });
        transaction.update(userRef, {
            tornadoShieldUntil: disaster.endsAt,
            updatedAt: now,
        });
        transaction.update(farmRef, {
            asics,
            ...totals,
            updatedAt: now,
        });
        return {
            success: true,
            message: 'Structural reinforcement activated',
            data: {
                tornadoShieldUntil: disaster.endsAt,
                remaining: consumables.tornado_shield ?? 0,
            },
        };
    });
    return result;
});
exports.useBlizzardShield = (0, callable_1.economyOnCall)('useBlizzardShield', async (_data, auth) => {
    if (!auth) {
        throw new callable_1.HttpsError('unauthenticated', 'Must be authenticated');
    }
    const uid = auth.uid;
    const now = Date.now();
    const result = await firebaseAdmin_1.db.runTransaction(async (transaction) => {
        const userRef = firebaseAdmin_1.db.collection('users').doc(uid);
        const inventoryRef = firebaseAdmin_1.db.collection('inventory').doc(uid);
        const farmRef = firebaseAdmin_1.db.collection('farms').doc(uid);
        const disasterRef = firebaseAdmin_1.db.collection('config').doc('naturalDisaster');
        const [userSnap, inventorySnap, farmSnap, disasterSnap] = await Promise.all([
            transaction.get(userRef),
            transaction.get(inventoryRef),
            transaction.get(farmRef),
            transaction.get(disasterRef),
        ]);
        if (!userSnap.exists) {
            throw new callable_1.HttpsError('not-found', 'User not found');
        }
        if (!inventorySnap.exists) {
            throw new callable_1.HttpsError('failed-precondition', 'No thermal blanket in inventory');
        }
        if (!farmSnap.exists) {
            throw new callable_1.HttpsError('not-found', 'Farm not found');
        }
        const disaster = disasterSnap.exists
            ? disasterSnap.data()
            : null;
        if (!disaster || now >= disaster.endsAt || disaster.type !== 'blizzard') {
            throw new callable_1.HttpsError('failed-precondition', 'No active blizzard');
        }
        const userData = userSnap.data();
        if ((userData.blizzardShieldUntil ?? 0) > now) {
            throw new callable_1.HttpsError('failed-precondition', 'Thermal blanket already active');
        }
        const consumables = getConsumables(inventorySnap.data());
        const owned = consumables.blizzard_shield ?? 0;
        if (owned <= 0) {
            throw new callable_1.HttpsError('failed-precondition', 'No thermal blanket in inventory');
        }
        consumables.blizzard_shield = owned - 1;
        if (consumables.blizzard_shield <= 0) {
            delete consumables.blizzard_shield;
        }
        const farmData = farmSnap.data();
        const asics = farmData.asics.map((a) => ({ ...a }));
        (0, naturalDisasters_1.applyBlizzardShieldUnfreeze)(asics);
        const totals = recalcFarmTotalsFromAsics(asics);
        transaction.update(inventoryRef, { consumables, updatedAt: now });
        transaction.update(userRef, {
            blizzardShieldUntil: disaster.endsAt,
            updatedAt: now,
        });
        transaction.update(farmRef, {
            asics,
            ...totals,
            updatedAt: now,
        });
        return {
            success: true,
            message: 'Thermal blanket activated',
            data: {
                blizzardShieldUntil: disaster.endsAt,
                remaining: consumables.blizzard_shield ?? 0,
            },
        };
    });
    return result;
});
exports.useSandstormShield = (0, callable_1.economyOnCall)('useSandstormShield', async (_data, auth) => {
    if (!auth) {
        throw new callable_1.HttpsError('unauthenticated', 'Must be authenticated');
    }
    const uid = auth.uid;
    const now = Date.now();
    const result = await firebaseAdmin_1.db.runTransaction(async (transaction) => {
        const userRef = firebaseAdmin_1.db.collection('users').doc(uid);
        const inventoryRef = firebaseAdmin_1.db.collection('inventory').doc(uid);
        const disasterRef = firebaseAdmin_1.db.collection('config').doc('naturalDisaster');
        const [userSnap, inventorySnap, disasterSnap] = await Promise.all([
            transaction.get(userRef),
            transaction.get(inventoryRef),
            transaction.get(disasterRef),
        ]);
        if (!userSnap.exists) {
            throw new callable_1.HttpsError('not-found', 'User not found');
        }
        if (!inventorySnap.exists) {
            throw new callable_1.HttpsError('failed-precondition', 'No sand filters in inventory');
        }
        const disaster = disasterSnap.exists
            ? disasterSnap.data()
            : null;
        if (!disaster || now >= disaster.endsAt || disaster.type !== 'sandstorm') {
            throw new callable_1.HttpsError('failed-precondition', 'No active sandstorm');
        }
        const userData = userSnap.data();
        if ((userData.sandstormShieldUntil ?? 0) > now) {
            throw new callable_1.HttpsError('failed-precondition', 'Sand filters already active');
        }
        const consumables = getConsumables(inventorySnap.data());
        const owned = consumables.sandstorm_shield ?? 0;
        if (owned <= 0) {
            throw new callable_1.HttpsError('failed-precondition', 'No sand filters in inventory');
        }
        consumables.sandstorm_shield = owned - 1;
        if (consumables.sandstorm_shield <= 0) {
            delete consumables.sandstorm_shield;
        }
        transaction.update(inventoryRef, { consumables, updatedAt: now });
        transaction.update(userRef, {
            sandstormShieldUntil: disaster.endsAt,
            updatedAt: now,
        });
        return {
            success: true,
            message: 'Sand filters activated',
            data: {
                sandstormShieldUntil: disaster.endsAt,
                remaining: consumables.sandstorm_shield ?? 0,
            },
        };
    });
    return result;
});
//# sourceMappingURL=shopExtras.js.map