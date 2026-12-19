"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.claimReferralProductionEarnings = exports.getMyReferrals = void 0;
exports.referralRelationDocId = referralRelationDocId;
exports.referralRelationRef = referralRelationRef;
exports.buildInitialReferralRelation = buildInitialReferralRelation;
exports.applyReferralProductionAccrual = applyReferralProductionAccrual;
exports.ensureReferralRelationDoc = ensureReferralRelationDoc;
exports.syncReferrerRelations = syncReferrerRelations;
const admin = __importStar(require("firebase-admin"));
const v2_1 = require("firebase-functions/v2");
const callable_1 = require("./callable");
const security_1 = require("./security");
const referrals_1 = require("./config/referrals");
function calcDaysRemaining(expiresAt, now) {
    if (now >= expiresAt)
        return 0;
    return Math.ceil((expiresAt - now) / (24 * 60 * 60 * 1000));
}
function getDb() {
    return admin.firestore();
}
function referralRelationDocId(referrerId, referredUid) {
    return `${referrerId}_${referredUid}`;
}
function referralRelationRef(referrerId, referredUid) {
    return getDb()
        .collection('referral_relations')
        .doc(referralRelationDocId(referrerId, referredUid));
}
function buildInitialReferralRelation(opts) {
    const linkedAt = opts.linkedAt ?? Date.now();
    return {
        referrerId: opts.referrerId,
        referredUid: opts.referredUid,
        referredNickname: opts.referredNickname?.trim() || '—',
        linkedAt,
        expiresAt: linkedAt + referrals_1.REFERRAL_PRODUCTION_BOOST_MS,
        lastAccrualAt: linkedAt,
        pendingMcm: 0,
        totalAccruedMcm: 0,
    };
}
function applyReferralProductionAccrual(relation, dailyProduction, now) {
    const updated = { ...relation };
    if (now >= relation.expiresAt) {
        return { relation: updated, accrualAdded: 0 };
    }
    const singlePeriodMcm = (0, security_1.round2)(dailyProduction * referrals_1.REFERRAL_PRODUCTION_SHARE_RATE);
    // Migrar pendiente apilado del modelo anterior (máx. un ciclo)
    if (singlePeriodMcm > 0 && updated.pendingMcm > singlePeriodMcm) {
        updated.pendingMcm = singlePeriodMcm;
    }
    // Pausado mientras haya recompensa sin reclamar
    if (updated.pendingMcm > 0) {
        return { relation: updated, accrualAdded: 0 };
    }
    if (now < relation.lastAccrualAt + referrals_1.REFERRAL_ACCRUAL_INTERVAL_MS) {
        return { relation: updated, accrualAdded: 0 };
    }
    updated.pendingMcm = singlePeriodMcm;
    return { relation: updated, accrualAdded: singlePeriodMcm };
}
async function ensureReferralRelationDoc(opts) {
    const ref = referralRelationRef(opts.referrerId, opts.referredUid);
    const snap = await ref.get();
    if (snap.exists) {
        const data = snap.data();
        const nickname = opts.referredNickname?.trim();
        if (nickname && nickname !== data.referredNickname) {
            await ref.set({ referredNickname: nickname, updatedAt: Date.now() }, { merge: true });
        }
        return;
    }
    await ref.set({
        ...buildInitialReferralRelation(opts),
        createdAt: Date.now(),
        updatedAt: Date.now(),
    });
}
async function syncReferrerRelations(referrerId) {
    const db = getDb();
    const now = Date.now();
    const referredSnap = await db.collection('users').where('referrerId', '==', referrerId).get();
    if (referredSnap.empty) {
        return [];
    }
    const summaries = [];
    const batch = db.batch();
    let writes = 0;
    for (const referredDoc of referredSnap.docs) {
        const referredUid = referredDoc.id;
        const referredUser = referredDoc.data();
        const nickname = referredUser.nickname?.trim() || '—';
        const relationRef = referralRelationRef(referrerId, referredUid);
        const relationSnap = await relationRef.get();
        let relation;
        if (!relationSnap.exists) {
            const linkedAt = referredUser.referralLinkedAt ?? referredUser.createdAt ?? now;
            relation = buildInitialReferralRelation({
                referrerId,
                referredUid,
                referredNickname: nickname,
                linkedAt,
            });
        }
        else {
            relation = relationSnap.data();
            relation.referredNickname = nickname;
        }
        const farmSnap = await db.collection('farms').doc(referredUid).get();
        const dailyProduction = farmSnap.exists
            ? (0, security_1.round2)(Number(farmSnap.data()?.totalProduction ?? 0))
            : 0;
        const { relation: updatedRelation } = applyReferralProductionAccrual(relation, dailyProduction, now);
        batch.set(relationRef, {
            ...updatedRelation,
            updatedAt: now,
        }, { merge: true });
        writes += 1;
        summaries.push({
            referredUid,
            nickname: updatedRelation.referredNickname,
            dailyProduction,
            pendingMcm: updatedRelation.pendingMcm,
            totalAccruedMcm: updatedRelation.totalAccruedMcm,
            linkedAt: updatedRelation.linkedAt,
            expiresAt: updatedRelation.expiresAt,
            active: now < updatedRelation.expiresAt,
            dailyShareEstimate: (0, security_1.round2)(dailyProduction * referrals_1.REFERRAL_PRODUCTION_SHARE_RATE),
            daysRemaining: calcDaysRemaining(updatedRelation.expiresAt, now),
        });
    }
    if (writes > 0) {
        await batch.commit();
    }
    summaries.sort((a, b) => b.pendingMcm - a.pendingMcm || b.linkedAt - a.linkedAt);
    return summaries;
}
exports.getMyReferrals = (0, callable_1.userOnCall)(async (_data, auth) => {
    const uid = auth.uid;
    const referrals = await syncReferrerRelations(uid);
    const totalPendingMcm = (0, security_1.round2)(referrals.reduce((sum, r) => sum + r.pendingMcm, 0));
    const totalDailyShareEstimate = (0, security_1.round2)(referrals.reduce((sum, r) => sum + r.dailyShareEstimate, 0));
    return {
        success: true,
        message: 'Referidos sincronizados.',
        data: {
            referrals,
            totalPendingMcm,
            totalDailyShareEstimate,
        },
    };
});
exports.claimReferralProductionEarnings = (0, callable_1.economyOnCall)('claimReferralProductionEarnings', async (_data, auth) => {
    const uid = auth.uid;
    const referrals = await syncReferrerRelations(uid);
    const totalPendingMcm = (0, security_1.round2)(referrals.reduce((sum, r) => sum + r.pendingMcm, 0));
    if (totalPendingMcm <= 0) {
        throw new callable_1.HttpsError('failed-precondition', 'No hay MCM de referidos por reclamar.');
    }
    const result = await getDb().runTransaction(async (transaction) => {
        const userRef = getDb().collection('users').doc(uid);
        // Firestore exige que TODAS las lecturas ocurran antes de cualquier escritura.
        // Leemos primero el usuario y todas las relaciones con pendiente, y solo
        // después aplicamos las escrituras.
        const relationRefs = referrals
            .filter((member) => member.pendingMcm > 0)
            .map((member) => referralRelationRef(uid, member.referredUid));
        const [userSnap, ...relationSnaps] = await Promise.all([
            transaction.get(userRef),
            ...relationRefs.map((ref) => transaction.get(ref)),
        ]);
        if (!userSnap.exists) {
            throw new callable_1.HttpsError('not-found', 'Usuario no encontrado');
        }
        const userData = userSnap.data();
        // Preparamos todas las escrituras de relaciones tras completar las lecturas.
        const claimedAt = Date.now();
        const relationWrites = [];
        let claimedTotal = 0;
        for (const relationSnap of relationSnaps) {
            if (!relationSnap.exists)
                continue;
            const relation = relationSnap.data();
            const pending = (0, security_1.round2)(relation.pendingMcm ?? 0);
            if (pending <= 0)
                continue;
            claimedTotal = (0, security_1.round2)(claimedTotal + pending);
            relationWrites.push({
                ref: relationSnap.ref,
                totalAccruedMcm: (0, security_1.round2)((relation.totalAccruedMcm ?? 0) + pending),
            });
        }
        if (claimedTotal <= 0) {
            throw new callable_1.HttpsError('failed-precondition', 'No hay MCM de referidos por reclamar.');
        }
        for (const write of relationWrites) {
            transaction.update(write.ref, {
                pendingMcm: 0,
                lastAccrualAt: claimedAt,
                totalAccruedMcm: write.totalAccruedMcm,
                updatedAt: claimedAt,
            });
        }
        const newBalance = (0, security_1.round2)((userData.balance ?? 0) + claimedTotal);
        transaction.update(userRef, {
            balance: newBalance,
            updatedAt: Date.now(),
        });
        const ledgerRef = getDb().collection('economy_ledger').doc();
        transaction.set(ledgerRef, {
            uid,
            action: 'claimReferralProductionEarnings',
            type: 'referral_production_share',
            amount: claimedTotal,
            balanceAfter: newBalance,
            ts: Date.now(),
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });
        return {
            claimedMcm: claimedTotal,
            newBalance,
        };
    });
    v2_1.logger.info('claimReferralProductionEarnings', { uid, claimedMcm: result.claimedMcm });
    return {
        success: true,
        message: `Reclamaste ${result.claimedMcm} MCM de tus referidos.`,
        data: result,
    };
});
//# sourceMappingURL=referralProductionShare.js.map