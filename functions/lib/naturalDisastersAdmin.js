"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.adminClearNaturalDisaster = exports.adminTriggerNaturalDisaster = exports.getNaturalDisasterAdmin = void 0;
const logger_1 = require("firebase-functions/logger");
const callable_1 = require("./callable");
const firebaseAdmin_1 = require("./firebaseAdmin");
const asicEconomy_1 = require("./asicEconomy");
const security_1 = require("./security");
const admin_1 = require("./admin");
const security_2 = require("./security");
const naturalDisasters_1 = require("./naturalDisasters");
const DISASTER_CONFIG_REF = () => firebaseAdmin_1.db.collection('config').doc('naturalDisaster');
async function runAdmin(action, auth, handler) {
    await (0, admin_1.assertIsAdmin)(auth);
    await (0, security_2.enforceAdminRateLimit)(auth.uid, action);
    return handler();
}
async function applyDisasterToAllFarms(disaster) {
    const farmsSnap = await firebaseAdmin_1.db.collection('farms').get();
    let batch = firebaseAdmin_1.db.batch();
    let ops = 0;
    let updated = 0;
    for (const doc of farmsSnap.docs) {
        const farm = (0, asicEconomy_1.syncFarmEconomyFromConfig)(doc.data());
        const asics = farm.asics.map((a) => ({ ...a }));
        (0, naturalDisasters_1.applyDisasterStartEffects)(disaster.type, asics, disaster);
        const totals = (0, security_1.recalcFarmTotalsFromAsics)(asics);
        batch.update(doc.ref, {
            asics,
            totalProduction: totals.totalProduction,
            totalEnergyCost: totals.totalEnergyCost,
            updatedAt: Date.now(),
        });
        ops += 1;
        updated += 1;
        if (ops >= 400) {
            await batch.commit();
            batch = firebaseAdmin_1.db.batch();
            ops = 0;
        }
    }
    if (ops > 0)
        await batch.commit();
    return updated;
}
async function clearDisasterFromAllFarms() {
    const farmsSnap = await firebaseAdmin_1.db.collection('farms').get();
    let batch = firebaseAdmin_1.db.batch();
    let ops = 0;
    let updated = 0;
    for (const doc of farmsSnap.docs) {
        const farm = doc.data();
        const asics = (farm.asics ?? []).map((a) => ({ ...a }));
        (0, naturalDisasters_1.clearDisasterFlagsFromAsics)(asics);
        const totals = (0, security_1.recalcFarmTotalsFromAsics)(asics);
        batch.update(doc.ref, {
            asics,
            totalProduction: totals.totalProduction,
            totalEnergyCost: totals.totalEnergyCost,
            updatedAt: Date.now(),
        });
        ops += 1;
        updated += 1;
        if (ops >= 400) {
            await batch.commit();
            batch = firebaseAdmin_1.db.batch();
            ops = 0;
        }
    }
    if (ops > 0)
        await batch.commit();
    return updated;
}
exports.getNaturalDisasterAdmin = (0, callable_1.legacyOnCall)(async (_data, auth) => {
    return runAdmin('getNaturalDisasterAdmin', auth, async () => {
        const snap = await DISASTER_CONFIG_REF().get();
        if (!snap.exists) {
            return { success: true, data: { active: null } };
        }
        const disaster = snap.data();
        if (Date.now() >= disaster.endsAt) {
            return { success: true, data: { active: null, expired: disaster } };
        }
        return { success: true, data: { active: disaster } };
    });
});
exports.adminTriggerNaturalDisaster = (0, callable_1.legacyOnCall)(async (data, auth) => {
    return runAdmin('adminTriggerNaturalDisaster', auth, async () => {
        const type = String(data?.type ?? '').trim();
        if (!(0, naturalDisasters_1.isNaturalDisasterType)(type)) {
            throw new callable_1.HttpsError('invalid-argument', 'Invalid disaster type');
        }
        const existing = await DISASTER_CONFIG_REF().get();
        if (existing.exists) {
            const current = existing.data();
            if (Date.now() < current.endsAt) {
                throw new callable_1.HttpsError('failed-precondition', 'A natural disaster is already active');
            }
        }
        const now = Date.now();
        const disaster = {
            type: type,
            startedAt: now,
            endsAt: now + naturalDisasters_1.DISASTER_DURATION_MS,
            triggeredBy: auth.uid,
            triggeredAt: now,
        };
        const farmsUpdated = await applyDisasterToAllFarms({ ...disaster });
        await DISASTER_CONFIG_REF().set(disaster);
        await firebaseAdmin_1.db.collection('admin_logs').add({
            action: 'adminTriggerNaturalDisaster',
            adminUid: auth.uid,
            type,
            startedAt: disaster.startedAt,
            endsAt: disaster.endsAt,
            farmsUpdated,
            createdAt: now,
        });
        logger_1.logger.info('adminTriggerNaturalDisaster', { type, farmsUpdated, adminUid: auth.uid });
        return {
            success: true,
            data: { disaster, farmsUpdated },
            message: 'Natural disaster activated',
        };
    });
});
exports.adminClearNaturalDisaster = (0, callable_1.legacyOnCall)(async (_data, auth) => {
    return runAdmin('adminClearNaturalDisaster', auth, async () => {
        const snap = await DISASTER_CONFIG_REF().get();
        if (!snap.exists) {
            return { success: true, data: { cleared: false }, message: 'No active disaster' };
        }
        const previous = snap.data();
        const farmsUpdated = await clearDisasterFromAllFarms();
        await DISASTER_CONFIG_REF().delete();
        await firebaseAdmin_1.db.collection('admin_logs').add({
            action: 'adminClearNaturalDisaster',
            adminUid: auth.uid,
            previousType: previous.type,
            farmsUpdated,
            createdAt: Date.now(),
        });
        return {
            success: true,
            data: { cleared: true, previous, farmsUpdated },
            message: 'Natural disaster cleared',
        };
    });
});
//# sourceMappingURL=naturalDisastersAdmin.js.map