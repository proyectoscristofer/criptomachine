"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.reviewMachineTransferAdmin = exports.getMachineTransferRequestsAdmin = void 0;
exports.transferFeeForType = transferFeeForType;
exports.round2 = round2;
exports.recalcFarmTotalsFromAsics = recalcFarmTotalsFromAsics;
const callable_1 = require("./callable");
const admin_1 = require("./admin");
const security_1 = require("./security");
const firebaseAdmin_1 = require("./firebaseAdmin");
const farmSlots_1 = require("./farmSlots");
const machines_1 = require("./machines");
const TRANSFER_FEE_RATE = 0.1;
function round2(n) {
    return Math.round(n * 100) / 100;
}
function transferFeeForType(type) {
    const cfg = machines_1.MACHINE_CONFIGS[type];
    if (!cfg)
        return 0;
    return round2(cfg.price * TRANSFER_FEE_RATE);
}
function recalcFarmTotalsFromAsics(asics) {
    const active = asics.filter((a) => a.status === 'active');
    return {
        totalProduction: active.reduce((s, a) => s + a.production, 0),
        totalEnergyCost: active.reduce((s, a) => s + a.energyCost, 0),
    };
}
function mapRequest(id, data) {
    return {
        id,
        senderUid: data.senderUid,
        senderEmail: data.senderEmail,
        recipientUid: data.recipientUid,
        recipientEmail: data.recipientEmail,
        recipientLabel: data.recipientLabel,
        originalAsicId: data.originalAsicId,
        asicType: data.asicType,
        asicLevel: data.asic?.level ?? 0,
        asicStatus: data.asic?.status ?? 'active',
        fee: data.fee,
        status: data.status ?? 'pending',
        createdAt: data.createdAt,
        updatedAt: data.updatedAt,
        reviewedAt: data.reviewedAt ?? null,
        reviewedBy: data.reviewedBy ?? null,
    };
}
exports.getMachineTransferRequestsAdmin = (0, callable_1.legacyOnCall)(async (data, auth) => {
    await (0, admin_1.assertIsAdmin)(auth);
    await (0, security_1.enforceAdminRateLimit)(auth.uid, 'getMachineTransferRequestsAdmin');
    const limit = Math.min(200, Math.max(10, Number(data?.limit) || 100));
    const statusFilter = String(data?.status ?? 'pending').trim();
    let query = firebaseAdmin_1.db.collection('machine_transfer_requests').orderBy('createdAt', 'desc');
    if (statusFilter !== 'all') {
        query = query.where('status', '==', statusFilter);
    }
    const snap = await query.limit(limit).get();
    const requests = snap.docs.map((doc) => mapRequest(doc.id, doc.data()));
    const pendingCount = requests.filter((item) => item.status === 'pending').length;
    return {
        success: true,
        data: {
            requests,
            total: requests.length,
            pendingCount,
        },
    };
});
exports.reviewMachineTransferAdmin = (0, callable_1.legacyOnCall)(async (data, auth) => {
    await (0, admin_1.assertIsAdmin)(auth);
    await (0, security_1.enforceAdminRateLimit)(auth.uid, 'reviewMachineTransferAdmin');
    const requestId = String(data?.requestId ?? '').trim();
    const decision = String(data?.decision ?? '').trim();
    if (!requestId) {
        throw new callable_1.HttpsError('invalid-argument', 'Request id required');
    }
    if (decision !== 'approved' && decision !== 'rejected') {
        throw new callable_1.HttpsError('invalid-argument', 'Invalid decision');
    }
    const requestRef = firebaseAdmin_1.db.collection('machine_transfer_requests').doc(requestId);
    const result = await firebaseAdmin_1.db.runTransaction(async (transaction) => {
        const requestSnap = await transaction.get(requestRef);
        if (!requestSnap.exists) {
            throw new callable_1.HttpsError('not-found', 'Transfer request not found');
        }
        const request = requestSnap.data();
        if (request.status !== 'pending') {
            throw new callable_1.HttpsError('failed-precondition', 'Transfer request already reviewed');
        }
        const now = Date.now();
        const senderUserRef = firebaseAdmin_1.db.collection('users').doc(request.senderUid);
        const senderFarmRef = firebaseAdmin_1.db.collection('farms').doc(request.senderUid);
        const recipientUserRef = firebaseAdmin_1.db.collection('users').doc(request.recipientUid);
        const recipientFarmRef = firebaseAdmin_1.db.collection('farms').doc(request.recipientUid);
        const [senderUserSnap, senderFarmSnap, recipientUserSnap, recipientFarmSnap] = await Promise.all([
            transaction.get(senderUserRef),
            transaction.get(senderFarmRef),
            transaction.get(recipientUserRef),
            transaction.get(recipientFarmRef),
        ]);
        if (!senderUserSnap.exists || !senderFarmSnap.exists) {
            throw new callable_1.HttpsError('not-found', 'Sender account not found');
        }
        if (!recipientUserSnap.exists || !recipientFarmSnap.exists) {
            throw new callable_1.HttpsError('not-found', 'Recipient account not found');
        }
        const senderUser = senderUserSnap.data();
        const senderFarm = senderFarmSnap.data();
        const recipientUser = recipientUserSnap.data();
        const recipientFarm = recipientFarmSnap.data();
        if (decision === 'rejected') {
            const restoredAsic = {
                ...request.asic,
                id: request.originalAsicId,
            };
            const senderAsics = [...senderFarm.asics, restoredAsic];
            const senderTotals = recalcFarmTotalsFromAsics(senderAsics);
            transaction.update(senderUserRef, {
                balance: round2(senderUser.balance + request.fee),
                updatedAt: now,
            });
            transaction.update(senderFarmRef, {
                asics: senderAsics,
                ...senderTotals,
                updatedAt: now,
            });
        }
        else {
            (0, farmSlots_1.assertFarmHasSlotForMachine)(recipientFarm.asics.length, recipientUser);
            const transferred = {
                ...request.asic,
                id: `${request.asicType}-xfer-${now}`,
                boughtAt: now,
                lastClaim: now,
                lastEnergyPaid: now,
            };
            const recipientAsics = [...recipientFarm.asics, transferred];
            const recipientTotals = recalcFarmTotalsFromAsics(recipientAsics);
            transaction.update(recipientFarmRef, {
                asics: recipientAsics,
                ...recipientTotals,
                updatedAt: now,
            });
        }
        transaction.update(requestRef, {
            status: decision,
            updatedAt: now,
            reviewedAt: now,
            reviewedBy: auth.uid,
        });
        return mapRequest(requestId, {
            ...request,
            status: decision,
            updatedAt: now,
            reviewedAt: now,
            reviewedBy: auth.uid,
        });
    });
    return {
        success: true,
        message: decision === 'approved' ? 'Transfer approved' : 'Transfer rejected',
        data: result,
    };
});
//# sourceMappingURL=machineTransferAdmin.js.map