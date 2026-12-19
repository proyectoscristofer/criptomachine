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
exports.round2 = round2;
exports.enforceAdminRateLimit = enforceAdminRateLimit;
exports.enforcePublicRateLimit = enforcePublicRateLimit;
exports.enforceOpenRateLimit = enforceOpenRateLimit;
exports.enforceRateLimit = enforceRateLimit;
exports.assertFarmIntegrity = assertFarmIntegrity;
exports.recalcFarmTotalsFromAsics = recalcFarmTotalsFromAsics;
exports.assertBalance = assertBalance;
exports.logEconomyEvent = logEconomyEvent;
const admin = __importStar(require("firebase-admin"));
const callable_1 = require("./callable");
function getDb() {
    return admin.firestore();
}
const ADMIN_RATE_LIMITS = {
    checkAdminAccess: { windowMs: 60000, max: 30 },
    getAdminDashboard: { windowMs: 60000, max: 20 },
    getAdminCustodySnapshot: { windowMs: 60000, max: 15 },
    getAdminUserDetail: { windowMs: 60000, max: 40 },
    setUserAccessBlocked: { windowMs: 60000, max: 30 },
    setUserWithdrawalAccess: { windowMs: 60000, max: 30 },
    setUserMcmTransferAccess: { windowMs: 60000, max: 30 },
    adminRechargeMcm: { windowMs: 60000, max: 20 },
    adminSetUserBalance: { windowMs: 60000, max: 20 },
    adminAdjustUserCoupons: { windowMs: 60000, max: 20 },
    adminSimulateTelegramDeposit: { windowMs: 60000, max: 10 },
    adminSimulateTelegramWithdrawal: { windowMs: 60000, max: 10 },
    getSimPlayersAdmin: { windowMs: 60000, max: 20 },
    createSimPlayer: { windowMs: 60000, max: 30 },
    updateSimPlayer: { windowMs: 60000, max: 40 },
    deleteSimPlayer: { windowMs: 60000, max: 30 },
    bulkDeleteSimPlayers: { windowMs: 60000, max: 10 },
    bulkCreateSimPlayers: { windowMs: 60000, max: 10 },
    translateSimPlayerNickname: { windowMs: 60000, max: 40 },
    getCreatorApplicationsAdmin: { windowMs: 60000, max: 30 },
    updateCreatorApplicationStatus: { windowMs: 60000, max: 40 },
    getReferralFirstPurchasePromoAdmin: { windowMs: 60000, max: 30 },
    addReferralFirstPurchasePromoUser: { windowMs: 60000, max: 40 },
    removeReferralFirstPurchasePromoUser: { windowMs: 60000, max: 40 },
    getBugReportsAdmin: { windowMs: 60000, max: 30 },
    updateBugReportStatus: { windowMs: 60000, max: 40 },
    getLiquidityDeferredWithdrawalsAdmin: { windowMs: 60000, max: 30 },
    cancelLiquidityDeferredWithdrawalAdmin: { windowMs: 60000, max: 20 },
    setLiquidityWithdrawalSystemPauseAdmin: { windowMs: 60000, max: 40 },
    getNaturalDisasterAdmin: { windowMs: 60000, max: 30 },
    adminTriggerNaturalDisaster: { windowMs: 60000, max: 10 },
    adminClearNaturalDisaster: { windowMs: 60000, max: 10 },
    adminSetUserWithdrawPin: { windowMs: 60000, max: 20 },
    adminResetUserWithdrawPin: { windowMs: 60000, max: 20 },
    adminSetUserWithdrawalPayout: { windowMs: 60000, max: 30 },
    getDuplicateWithdrawalWalletsAdmin: { windowMs: 60000, max: 15 },
    getMachineTransferRequestsAdmin: { windowMs: 60000, max: 30 },
    reviewMachineTransferAdmin: { windowMs: 60000, max: 40 },
    getWithdrawalsHistoryAdmin: { windowMs: 60000, max: 30 },
    updateWithdrawalAdmin: { windowMs: 60000, max: 40 },
};
const PUBLIC_RATE_LIMITS = {
    getPublicFarmByNickname: { windowMs: 60000, max: 30 },
};
const OPEN_RATE_LIMITS = {
    getServerPresence: { windowMs: 60000, max: 60 },
    submitCreatorApplication: { windowMs: 3600000, max: 5 },
    submitBugReport: { windowMs: 3600000, max: 8 },
};
const RATE_LIMITS = {
    buyAsic: { windowMs: 60000, max: 20 },
    repairAsic: { windowMs: 60000, max: 30 },
    resumeMining: { windowMs: 60000, max: 30 },
    payEnergy: { windowMs: 60000, max: 20 },
    claimRewards: { windowMs: 60000, max: 6 },
    fuseMachines: { windowMs: 60000, max: 15 },
    transferAsic: { windowMs: 60000, max: 10 },
    listAsicForSale: { windowMs: 60000, max: 15 },
    sellAsicToSystem: { windowMs: 60000, max: 15 },
    cancelMarketplaceListing: { windowMs: 60000, max: 15 },
    buyMarketplaceListing: { windowMs: 60000, max: 15 },
    createCryptoDeposit: { windowMs: 60000, max: 10 },
    regenerateCryptoDeposit: { windowMs: 60000, max: 10 },
    syncCryptoDeposit: { windowMs: 60000, max: 30 },
    requestWithdrawal: { windowMs: 60000, max: 8 },
    syncWithdrawals: { windowMs: 60000, max: 20 },
    getWithdrawalConfig: { windowMs: 60000, max: 30 },
    purchaseMetaBot: { windowMs: 60000, max: 15 },
    syncMetaBot: { windowMs: 60000, max: 12 },
    setMetaBotEnabled: { windowMs: 60000, max: 30 },
    purchaseFarmSlot: { windowMs: 60000, max: 20 },
    buySurpriseBox: { windowMs: 60000, max: 30 },
    buyShopExtra: { windowMs: 60000, max: 30 },
    useStormShield: { windowMs: 60000, max: 20 },
    useTornadoShield: { windowMs: 60000, max: 20 },
    useBlizzardShield: { windowMs: 60000, max: 20 },
    useSandstormShield: { windowMs: 60000, max: 20 },
    openSurpriseBox: { windowMs: 60000, max: 30 },
    deployMachineFromInventory: { windowMs: 60000, max: 30 },
    storeMachineInInventory: { windowMs: 60000, max: 30 },
    buyLootRouletteSpin: { windowMs: 60000, max: 30 },
    claimReferralReward: { windowMs: 60000, max: 10 },
    claimReferralProductionEarnings: { windowMs: 60000, max: 10 },
    sendMcm: { windowMs: 60000, max: 15 },
    setWorkerAvailability: { windowMs: 60000, max: 30 },
    requestFarmJob: { windowMs: 60000, max: 20 },
    respondFarmJobRequest: { windowMs: 60000, max: 30 },
    cancelFarmJob: { windowMs: 60000, max: 20 },
    runFarmJobTurn: { windowMs: 60000, max: 12 },
    runFarmJobAction: { windowMs: 60000, max: 30 },
};
function round2(n) {
    return Math.round(n * 100) / 100;
}
/** Límite de llamadas admin por UID */
async function enforceAdminRateLimit(uid, action) {
    const rule = ADMIN_RATE_LIMITS[action];
    const ref = getDb().collection('rate_limits').doc(`admin_${uid}_${action}`);
    const now = Date.now();
    await getDb().runTransaction(async (tx) => {
        const snap = await tx.get(ref);
        const data = snap.data();
        const windowStart = data?.windowStart ?? now;
        const count = data?.count ?? 0;
        if (now - windowStart > rule.windowMs) {
            tx.set(ref, { windowStart: now, count: 1, updatedAt: now });
            return;
        }
        if (count >= rule.max) {
            throw new callable_1.HttpsError('resource-exhausted', 'Demasiadas solicitudes de administración. Espera un momento.');
        }
        tx.set(ref, { windowStart, count: count + 1, updatedAt: now });
    });
}
/** Límite de búsquedas públicas (visitas de granja, etc.) */
async function enforcePublicRateLimit(uid, action) {
    const rule = PUBLIC_RATE_LIMITS[action];
    const ref = getDb().collection('rate_limits').doc(`public_${uid}_${action}`);
    const now = Date.now();
    await getDb().runTransaction(async (tx) => {
        const snap = await tx.get(ref);
        const data = snap.data();
        const windowStart = data?.windowStart ?? now;
        const count = data?.count ?? 0;
        if (now - windowStart > rule.windowMs) {
            tx.set(ref, { windowStart: now, count: 1, updatedAt: now });
            return;
        }
        if (count >= rule.max) {
            throw new callable_1.HttpsError('resource-exhausted', 'Demasiadas búsquedas seguidas. Espera un momento e inténtalo de nuevo.');
        }
        tx.set(ref, { windowStart, count: count + 1, updatedAt: now });
    });
}
/** Límite de llamadas abiertas (sin auth) por clave e IP */
async function enforceOpenRateLimit(key, action) {
    const rule = OPEN_RATE_LIMITS[action];
    const ref = getDb().collection('rate_limits').doc(`open_${action}_${key}`);
    const now = Date.now();
    await getDb().runTransaction(async (tx) => {
        const snap = await tx.get(ref);
        const data = snap.data();
        const windowStart = data?.windowStart ?? now;
        const count = data?.count ?? 0;
        if (now - windowStart > rule.windowMs) {
            tx.set(ref, { windowStart: now, count: 1, updatedAt: now });
            return;
        }
        if (count >= rule.max) {
            throw new callable_1.HttpsError('resource-exhausted', 'Demasiadas solicitudes. Espera un momento.');
        }
        tx.set(ref, { windowStart, count: count + 1, updatedAt: now });
    });
}
/** Límite de llamadas por usuario y acción (anti-spam / anti-bot básico) */
async function enforceRateLimit(uid, action) {
    const rule = RATE_LIMITS[action];
    const ref = getDb().collection('rate_limits').doc(`${uid}_${action}`);
    const now = Date.now();
    await getDb().runTransaction(async (tx) => {
        const snap = await tx.get(ref);
        const data = snap.data();
        const windowStart = data?.windowStart ?? now;
        const count = data?.count ?? 0;
        if (now - windowStart > rule.windowMs) {
            tx.set(ref, { windowStart: now, count: 1, updatedAt: now });
            return;
        }
        if (count >= rule.max) {
            throw new callable_1.HttpsError('resource-exhausted', 'Demasiadas acciones seguidas. Espera un momento e inténtalo de nuevo.');
        }
        tx.set(ref, { windowStart, count: count + 1, updatedAt: now });
    });
}
/** Comprueba IDs únicos y stats dentro de límites de catálogo */
function assertFarmIntegrity(asics, configs) {
    const seen = new Set();
    for (const asic of asics) {
        if (!asic.id || seen.has(asic.id)) {
            throw new callable_1.HttpsError('failed-precondition', 'Inventario de máquinas inválido');
        }
        seen.add(asic.id);
        const cfg = configs[asic.type];
        if (!cfg) {
            throw new callable_1.HttpsError('failed-precondition', 'Tipo de máquina no reconocido');
        }
        const maxProd = cfg.production * 1.05;
        const maxEnergy = cfg.energyCost * 1.05;
        if (asic.production > maxProd || asic.energyCost > maxEnergy) {
            throw new callable_1.HttpsError('failed-precondition', 'Estadísticas de máquina fuera de rango');
        }
    }
}
function recalcFarmTotalsFromAsics(asics) {
    const active = asics.filter((a) => a.status === 'active');
    return {
        totalProduction: round2(active.reduce((s, a) => s + a.production, 0)),
        totalEnergyCost: round2(active.reduce((s, a) => s + a.energyCost, 0)),
    };
}
function assertBalance(balance) {
    if (!Number.isFinite(balance) || balance < 0) {
        throw new callable_1.HttpsError('failed-precondition', 'Balance inválido');
    }
}
/** Bitácora append-only para auditoría y detección de trampas */
async function logEconomyEvent(uid, action, result, requestData) {
    if (!result?.success)
        return;
    await getDb().collection('economy_ledger').add({
        uid,
        action,
        ts: Date.now(),
        balanceAfter: result.data?.newBalance ?? null,
        amount: result.data?.amount ?? result.data?.totalRewards ?? result.data?.price ?? null,
        asicId: result.data?.asicId ?? result.data?.listingId ?? null,
        request: sanitizeRequest(requestData),
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });
}
function sanitizeRequest(data) {
    if (!data || typeof data !== 'object')
        return null;
    const copy = { ...data };
    delete copy.recipientEmail;
    return copy;
}
//# sourceMappingURL=security.js.map