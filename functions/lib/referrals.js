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
exports.claimReferralReward = void 0;
exports.normalizeReferralNickname = normalizeReferralNickname;
exports.buildReferrerNicknameQuery = buildReferrerNicknameQuery;
exports.applyFirstMachineReferralRewards = applyFirstMachineReferralRewards;
const admin = __importStar(require("firebase-admin"));
const v2_1 = require("firebase-functions/v2");
const callable_1 = require("./callable");
const farmSlots_1 = require("./farmSlots");
const security_1 = require("./security");
const machines_1 = require("./machines");
const asicEconomy_1 = require("./asicEconomy");
const machineBalance_1 = require("./machineBalance");
const referrals_1 = require("./config/referrals");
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
    if (!opts.isFirstMachine || !opts.referralCode) {
        return result;
    }
    const referrerNickname = normalizeReferralNickname(opts.referralCode);
    if (!referrerNickname || referrerNickname === opts.buyer.nickname) {
        return result;
    }
    const nicknameSnap = opts.referrerSnap ?? (await transaction.get(buildReferrerNicknameQuery(referrerNickname)));
    if (nicknameSnap.size !== 1) {
        return result;
    }
    const referrerDoc = nicknameSnap.docs[0];
    const referrerUid = referrerDoc.id;
    if (referrerUid === opts.buyerUid) {
        return result;
    }
    const referrerData = referrerDoc.data();
    const referrerUpdates = {
        updatedAt: Date.now(),
    };
    let shouldUpdateReferrer = false;
    if (!opts.buyer.hasRecharged) {
        referrerUpdates.referralPoints =
            (referrerData.referralPoints ?? 0) + referrals_1.REFERRAL_POINTS_PER_REFERRAL;
        opts.userUpdates.hasRecharged = true;
        opts.userUpdates.referrerId = referrerUid;
        result.linkedReferrerId = referrerUid;
        result.pointsGranted = referrals_1.REFERRAL_POINTS_PER_REFERRAL;
        shouldUpdateReferrer = true;
    }
    if (!opts.buyer.referralFirstMachineCouponRewardGranted) {
        const currentCoupons = referrerData.coupons ?? 0;
        referrerUpdates.coupons = currentCoupons + referrals_1.REFERRAL_FIRST_MACHINE_COUPONS;
        opts.userUpdates.referralFirstMachineCouponRewardGranted = true;
        result.couponsGranted = referrals_1.REFERRAL_FIRST_MACHINE_COUPONS;
        shouldUpdateReferrer = true;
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
        const machineCount = farmData?.asics.length ?? 0;
        (0, farmSlots_1.assertFarmHasSlotForMachine)(machineCount, user);
        if (farmData) {
            const syncedFarm = (0, asicEconomy_1.syncFarmEconomyFromConfig)(farmData);
            (0, security_1.assertFarmIntegrity)(syncedFarm.asics, machines_1.MACHINE_CONFIGS);
        }
        const now = Date.now();
        const asicId = `${machineType}-${now}`;
        const newAsic = {
            id: asicId,
            type: machineType,
            level: machineConfig.level,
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
        const newPoints = points - referrals_1.REFERRAL_POINTS_FOR_REWARD;
        transaction.update(userRef, {
            referralPoints: newPoints,
            updatedAt: now,
        });
        if (farmSnap.exists && farmData) {
            transaction.update(farmRef, {
                asics: [...farmData.asics, newAsic],
                totalProduction: (0, security_1.round2)(farmData.totalProduction + machineConfig.production),
                totalEnergyCost: (0, security_1.round2)(farmData.totalEnergyCost + machineConfig.energyCost),
                updatedAt: now,
            });
        }
        else {
            transaction.set(farmRef, {
                uid,
                asics: [newAsic],
                totalProduction: machineConfig.production,
                totalEnergyCost: machineConfig.energyCost,
                createdAt: now,
                updatedAt: now,
            });
        }
        return {
            asicId,
            referralPoints: newPoints,
            machineType,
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