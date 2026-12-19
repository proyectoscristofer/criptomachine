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
exports.removeReferralFirstPurchasePromoUser = exports.addReferralFirstPurchasePromoUser = exports.getReferralFirstPurchasePromoAdmin = exports.checkReferralFirstPurchasePromo = exports.REFERRAL_FIRST_PURCHASE_DISCOUNT_RATE = void 0;
exports.isReferrerFirstPurchasePromoEnabled = isReferrerFirstPurchasePromoEnabled;
const admin = __importStar(require("firebase-admin"));
const callable_1 = require("./callable");
const admin_1 = require("./admin");
const security_1 = require("./security");
const referrals_1 = require("./referrals");
const referrals_2 = require("./config/referrals");
Object.defineProperty(exports, "REFERRAL_FIRST_PURCHASE_DISCOUNT_RATE", { enumerable: true, get: function () { return referrals_2.REFERRAL_FIRST_PURCHASE_DISCOUNT_RATE; } });
const COLLECTION = 'referral_first_purchase_promo';
function getDb() {
    return admin.firestore();
}
async function isReferrerFirstPurchasePromoEnabled(referrerId, transaction) {
    const ref = getDb().collection(COLLECTION).doc(referrerId);
    const snap = transaction ? await transaction.get(ref) : await ref.get();
    return snap.exists;
}
async function resolveReferrerIdFromNickname(nickname) {
    const normalized = (0, referrals_1.normalizeReferralNickname)(nickname);
    if (!normalized)
        return null;
    const snap = await getDb().collection('users').where('nickname', '==', normalized).limit(2).get();
    if (snap.size !== 1)
        return null;
    return snap.docs[0].id;
}
function mapPromoDoc(id, data) {
    return {
        uid: id,
        nickname: data.nickname,
        addedAt: data.addedAt,
        addedBy: data.addedBy,
    };
}
/** Comprueba si un nickname de referido tiene la promo de 10% en primera compra activa (público). */
exports.checkReferralFirstPurchasePromo = (0, callable_1.legacyOnCall)(async (data) => {
    const nickname = (0, referrals_1.normalizeReferralNickname)(String(data?.referralNickname ?? ''));
    if (!nickname) {
        return { success: true, data: { eligible: false } };
    }
    const referrerId = await resolveReferrerIdFromNickname(nickname);
    if (!referrerId) {
        return { success: true, data: { eligible: false } };
    }
    const eligible = await isReferrerFirstPurchasePromoEnabled(referrerId);
    return { success: true, data: { eligible } };
});
exports.getReferralFirstPurchasePromoAdmin = (0, callable_1.legacyOnCall)(async (_data, auth) => {
    await (0, admin_1.assertIsAdmin)(auth);
    await (0, security_1.enforceAdminRateLimit)(auth.uid, 'getReferralFirstPurchasePromoAdmin');
    const snap = await getDb().collection(COLLECTION).orderBy('addedAt', 'desc').limit(200).get();
    const users = snap.docs.map((doc) => mapPromoDoc(doc.id, doc.data()));
    return {
        success: true,
        data: {
            users,
            total: users.length,
        },
    };
});
exports.addReferralFirstPurchasePromoUser = (0, callable_1.legacyOnCall)(async (data, auth) => {
    await (0, admin_1.assertIsAdmin)(auth);
    await (0, security_1.enforceAdminRateLimit)(auth.uid, 'addReferralFirstPurchasePromoUser');
    const nickname = (0, referrals_1.normalizeReferralNickname)(String(data?.nickname ?? ''));
    if (!nickname) {
        throw new callable_1.HttpsError('invalid-argument', 'Nickname inválido (3–16 caracteres).');
    }
    const userSnap = await getDb().collection('users').where('nickname', '==', nickname).limit(2).get();
    if (userSnap.size !== 1) {
        throw new callable_1.HttpsError('not-found', 'Usuario no encontrado con ese nickname.');
    }
    const uid = userSnap.docs[0].id;
    const now = Date.now();
    const doc = {
        uid,
        nickname,
        addedAt: now,
        addedBy: auth.uid,
    };
    await getDb().collection(COLLECTION).doc(uid).set(doc);
    return {
        success: true,
        message: 'Usuario agregado a la promo de primera compra.',
        data: mapPromoDoc(uid, doc),
    };
});
exports.removeReferralFirstPurchasePromoUser = (0, callable_1.legacyOnCall)(async (data, auth) => {
    await (0, admin_1.assertIsAdmin)(auth);
    await (0, security_1.enforceAdminRateLimit)(auth.uid, 'removeReferralFirstPurchasePromoUser');
    const uid = String(data?.uid ?? '').trim();
    if (!uid) {
        throw new callable_1.HttpsError('invalid-argument', 'UID requerido.');
    }
    const ref = getDb().collection(COLLECTION).doc(uid);
    const snap = await ref.get();
    if (!snap.exists) {
        throw new callable_1.HttpsError('not-found', 'Usuario no está en la lista promo.');
    }
    await ref.delete();
    return {
        success: true,
        message: 'Usuario eliminado de la promo de primera compra.',
    };
});
//# sourceMappingURL=referralFirstPurchasePromo.js.map