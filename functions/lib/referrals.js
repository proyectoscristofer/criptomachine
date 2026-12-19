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
exports.claimReferralReward = exports.linkReferralNickname = void 0;
exports.normalizeReferralNickname = normalizeReferralNickname;
exports.buildReferrerNicknameQuery = buildReferrerNicknameQuery;
exports.applyFirstMachineReferralRewards = applyFirstMachineReferralRewards;
const admin = __importStar(require("firebase-admin"));
const v2_1 = require("firebase-functions/v2");
const callable_1 = require("./callable");
const security_1 = require("./security");
const machines_1 = require("./machines");
const asicEconomy_1 = require("./asicEconomy");
const inventory_1 = require("./inventory");
const referrals_1 = require("./config/referrals");
const referralProductionShare_1 = require("./referralProductionShare");
const userNotifications_1 = require("./userNotifications");
const referralFirstPurchasePromo_1 = require("./referralFirstPurchasePromo");
const NICKNAME_RE = /^[a-zA-Z0-9_]{3,16}$/;
function normalizeReferralNickname(code) {
    const trimmed = code.trim();
    return NICKNAME_RE.test(trimmed) ? trimmed : null;
}
/** Otorga puntos y cupones al referidor en la primera compra de máquina del referido. */
function buildReferrerNicknameQuery(referrerNickname) {
    return getDb().collection('users').where('nickname', '==', referrerNickname).limit(2);
}
async function applyFirstMachineReferralRewards(transaction, opts) {
    const result = {};
    const needsReferralCatchUp = !opts.buyer.referralFirstMachinePointsGranted &&
        (!!opts.buyer.referrerId || !!opts.referralCode);
    if (!opts.isFirstMachine && !needsReferralCatchUp) {
        return result;
    }
    let referrerDoc;
    let referrerUid;
    if (opts.referrerDocSnap?.exists && opts.buyer.referrerId) {
        referrerUid = opts.buyer.referrerId;
        if (referrerUid === opts.buyerUid) {
            return result;
        }
        referrerDoc = opts.referrerDocSnap;
    }
    else if (opts.referralCode) {
        const referrerNickname = normalizeReferralNickname(opts.referralCode);
        if (!referrerNickname || referrerNickname === opts.buyer.nickname) {
            return result;
        }
        const nicknameSnap = opts.referrerSnap ?? (await transaction.get(buildReferrerNicknameQuery(referrerNickname)));
        if (nicknameSnap.size !== 1) {
            return result;
        }
        referrerDoc = nicknameSnap.docs[0];
        referrerUid = referrerDoc.id;
        if (referrerUid === opts.buyerUid) {
            return result;
        }
        if (!opts.buyer.referrerId) {
            opts.userUpdates.referrerId = referrerUid;
            opts.userUpdates.referralLinkedAt = Date.now();
            result.linkedReferrerId = referrerUid;
        }
        else if (!opts.buyer.referralLinkedAt) {
            opts.userUpdates.referralLinkedAt = Date.now();
        }
    }
    else {
        return result;
    }
    if (!referrerDoc || !referrerUid) {
        return result;
    }
    const referrerData = referrerDoc.data();
    const referrerUpdates = {
        updatedAt: Date.now(),
    };
    let shouldUpdateReferrer = false;
    if (!opts.buyer.referralFirstMachinePointsGranted) {
        referrerUpdates.referralPoints =
            (referrerData.referralPoints ?? 0) + referrals_1.REFERRAL_POINTS_PER_REFERRAL;
        opts.userUpdates.referralFirstMachinePointsGranted = true;
        result.pointsGranted = referrals_1.REFERRAL_POINTS_PER_REFERRAL;
        shouldUpdateReferrer = true;
        (0, userNotifications_1.queueUserNotification)(transaction, {
            uid: referrerUid,
            type: 'referral_points',
            params: {
                points: referrals_1.REFERRAL_POINTS_PER_REFERRAL,
                totalPoints: (referrerData.referralPoints ?? 0) + referrals_1.REFERRAL_POINTS_PER_REFERRAL,
                referralNickname: opts.buyer.nickname ?? '',
            },
        });
    }
    if (!opts.buyer.referralFirstMachineCouponRewardGranted) {
        const currentCoupons = referrerData.coupons ?? 0;
        referrerUpdates.coupons = currentCoupons + referrals_1.REFERRAL_FIRST_MACHINE_COUPONS;
        opts.userUpdates.referralFirstMachineCouponRewardGranted = true;
        result.couponsGranted = referrals_1.REFERRAL_FIRST_MACHINE_COUPONS;
        shouldUpdateReferrer = true;
        (0, userNotifications_1.queueUserNotification)(transaction, {
            uid: referrerUid,
            type: 'referral_coupons',
            params: {
                coupons: referrals_1.REFERRAL_FIRST_MACHINE_COUPONS,
                referralNickname: opts.buyer.nickname ?? '',
            },
        });
        const ledgerRef = getDb().collection('economy_ledger').doc();
        transaction.set(ledgerRef, {
            uid: referrerUid,
            referredUid: opts.buyerUid,
            action: 'referralFirstMachineCoupons',
            type: 'referral_reward',
            amount: referrals_1.REFERRAL_FIRST_MACHINE_COUPONS,
            couponsAfter: currentCoupons + referrals_1.REFERRAL_FIRST_MACHINE_COUPONS,
            ts: Date.now(),
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });
    }
    if (shouldUpdateReferrer) {
        transaction.update(referrerDoc.ref, referrerUpdates);
    }
    return result;
}
/** Vincula al referidor por nickname al registrarse (persiste referrerId en el servidor). */
exports.linkReferralNickname = (0, callable_1.userOnCall)(async (data, auth) => {
    const uid = auth.uid;
    const nickname = normalizeReferralNickname(data?.referralNickname ?? '');
    if (!nickname) {
        throw new callable_1.HttpsError('invalid-argument', 'Código de referido inválido.');
    }
    let linkedReferrerUid;
    let referredLabel;
    await getDb().runTransaction(async (transaction) => {
        const userRef = getDb().collection('users').doc(uid);
        const userSnap = await transaction.get(userRef);
        if (!userSnap.exists) {
            throw new callable_1.HttpsError('not-found', 'Usuario no encontrado');
        }
        const user = userSnap.data();
        if (user.referrerId) {
            return;
        }
        if (user.nickname && user.nickname === nickname) {
            return;
        }
        const referrerSnap = await transaction.get(buildReferrerNicknameQuery(nickname));
        if (referrerSnap.size !== 1) {
            return;
        }
        const referrerUid = referrerSnap.docs[0].id;
        if (referrerUid === uid) {
            return;
        }
        linkedReferrerUid = referrerUid;
        referredLabel = user.nickname?.trim() || user.email?.trim() || '—';
        const promoEnabled = await (0, referralFirstPurchasePromo_1.isReferrerFirstPurchasePromoEnabled)(referrerUid, transaction);
        const userUpdates = {
            referrerId: referrerUid,
            referralLinkedAt: Date.now(),
            updatedAt: Date.now(),
        };
        if (promoEnabled) {
            userUpdates.referralFirstPurchaseDiscountEligible = true;
        }
        transaction.update(userRef, userUpdates);
    });
    if (linkedReferrerUid) {
        await (0, referralProductionShare_1.ensureReferralRelationDoc)({
            referrerId: linkedReferrerUid,
            referredUid: uid,
            referredNickname: referredLabel,
        });
        await (0, userNotifications_1.createUserNotification)({
            uid: linkedReferrerUid,
            type: 'referral_signup',
            params: {
                referralNickname: referredLabel ?? '—',
            },
        });
    }
    v2_1.logger.info('linkReferralNickname', { uid, nickname, linkedReferrerUid });
    return {
        success: true,
        message: 'Referido vinculado.',
    };
});
function getDb() {
    return admin.firestore();
}
exports.claimReferralReward = (0, callable_1.economyOnCall)('claimReferralReward', async (_data, auth) => {
    const uid = auth.uid;
    const machineType = referrals_1.REFERRAL_REWARD_MACHINE;
    const machineConfig = machines_1.MACHINE_CONFIGS[machineType];
    if (!machineConfig) {
        throw new callable_1.HttpsError('internal', 'Recompensa de referidos no configurada.');
    }
    const result = await getDb().runTransaction(async (transaction) => {
        const userRef = getDb().collection('users').doc(uid);
        const farmRef = getDb().collection('farms').doc(uid);
        const userSnap = await transaction.get(userRef);
        const farmSnap = await transaction.get(farmRef);
        if (!userSnap.exists) {
            throw new callable_1.HttpsError('not-found', 'Usuario no encontrado');
        }
        const user = userSnap.data();
        const points = user.referralPoints ?? 0;
        if (points < referrals_1.REFERRAL_POINTS_FOR_REWARD) {
            throw new callable_1.HttpsError('failed-precondition', `Necesitas ${referrals_1.REFERRAL_POINTS_FOR_REWARD} puntos de referidos para reclamar la máquina Spark.`);
        }
        const farmData = farmSnap.exists ? farmSnap.data() : null;
        if (farmData) {
            const syncedFarm = (0, asicEconomy_1.syncFarmEconomyFromConfig)(farmData);
            (0, security_1.assertFarmIntegrity)(syncedFarm.asics, machines_1.MACHINE_CONFIGS);
        }
        const now = Date.now();
        const asicId = `${machineType}-${now}`;
        const newAsic = (0, inventory_1.createAsicFromConfig)(machineType, machineConfig, asicId);
        const newPoints = points - referrals_1.REFERRAL_POINTS_FOR_REWARD;
        transaction.update(userRef, {
            referralPoints: newPoints,
            updatedAt: now,
        });
        (0, userNotifications_1.queueUserNotification)(transaction, {
            uid,
            type: 'referral_reward',
            params: {
                machineType,
                pointsSpent: referrals_1.REFERRAL_POINTS_FOR_REWARD,
                pointsRemaining: newPoints,
            },
        });
        const { destination } = await (0, inventory_1.addMachineToFarmOrInventory)(transaction, uid, newAsic, user);
        return {
            asicId,
            referralPoints: newPoints,
            machineType,
            destination,
        };
    });
    v2_1.logger.info('claimReferralReward', { uid, machineType: result.machineType });
    return {
        success: true,
        message: `¡Máquina ${machineType} reclamada! Se descontaron ${referrals_1.REFERRAL_POINTS_FOR_REWARD} puntos de referidos.`,
        data: result,
    };
});
//# sourceMappingURL=referrals.js.map