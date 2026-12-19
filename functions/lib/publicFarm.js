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
exports.getPublicFarmByNickname = void 0;
exports.findUserByNickname = findUserByNickname;
const admin = __importStar(require("firebase-admin"));
const callable_1 = require("./callable");
const farmSlots_1 = require("./config/farmSlots");
const metaBot_1 = require("./config/metaBot");
const simPlayers_1 = require("./simPlayers");
const USER_NICKNAME_RE = /^[a-zA-Z0-9_]{3,16}$/;
const SIM_NICKNAME_RE = /^[\p{L}\p{N}_]{3,16}$/u;
function toPublicAsic(raw) {
    return {
        id: String(raw.id ?? ''),
        type: String(raw.type ?? ''),
        level: Number(raw.level ?? 1),
        status: String(raw.status ?? 'offline'),
        durability: Number(raw.durability ?? 0),
        maxDurability: raw.maxDurability != null ? Number(raw.maxDurability) : undefined,
        energyCost: Number(raw.energyCost ?? 0),
        production: Number(raw.production ?? 0),
        lastClaim: Number(raw.lastClaim ?? 0),
        lastEnergyPaid: raw.lastEnergyPaid != null ? Number(raw.lastEnergyPaid) : undefined,
        disasterPaused: raw.disasterPaused === true,
        profitMultiplier: raw.profitMultiplier != null ? Number(raw.profitMultiplier) : undefined,
    };
}
function getDb() {
    return admin.firestore();
}
async function findUserByNickname(nickname) {
    const trimmed = nickname.trim();
    if (!USER_NICKNAME_RE.test(trimmed)) {
        return null;
    }
    const lower = trimmed.toLowerCase();
    const db = getDb();
    const byLower = await db.collection('users').where('nicknameLower', '==', lower).limit(2).get();
    if (byLower.size === 1)
        return byLower.docs[0].data();
    if (byLower.size > 1) {
        throw new callable_1.HttpsError('internal', 'Conflicto al buscar jugador');
    }
    const byExact = await db.collection('users').where('nickname', '==', trimmed).limit(2).get();
    if (byExact.size === 1)
        return byExact.docs[0].data();
    if (lower !== trimmed) {
        const byLegacyLower = await db.collection('users').where('nickname', '==', lower).limit(2).get();
        if (byLegacyLower.size === 1)
            return byLegacyLower.docs[0].data();
    }
    return null;
}
async function findSimPlayerByNickname(nickname) {
    const trimmed = nickname.trim();
    if (!SIM_NICKNAME_RE.test(trimmed))
        return null;
    const lower = (0, simPlayers_1.nicknameLookupKey)(trimmed);
    const db = getDb();
    const snap = await db.collection('simPlayers').where('nicknameLower', '==', lower).limit(1).get();
    if (snap.empty)
        return null;
    const sim = snap.docs[0].data();
    return sim.enabled ? sim : null;
}
exports.getPublicFarmByNickname = (0, callable_1.publicOnCall)('getPublicFarmByNickname', async (data) => {
    const nickname = String(data?.nickname ?? '').trim();
    if (!nickname) {
        throw new callable_1.HttpsError('invalid-argument', 'Indica un nickname');
    }
    const user = await findUserByNickname(nickname);
    if (!user?.uid) {
        const sim = await findSimPlayerByNickname(nickname);
        if (!sim) {
            return {
                success: false,
                message: 'Jugador no encontrado',
                error: 'Jugador no encontrado',
            };
        }
        return {
            success: true,
            message: 'Granja cargada',
            data: (0, simPlayers_1.buildSimPublicFarm)(sim, sim.nickname),
        };
    }
    if (user.blocked) {
        return {
            success: false,
            message: 'Granja no disponible',
            error: 'Granja no disponible',
        };
    }
    const farmSnap = await getDb().collection('farms').doc(user.uid).get();
    const farm = farmSnap.exists ? farmSnap.data() : null;
    const asics = (farm?.asics ?? []).map((a) => toPublicAsic(a));
    const extraSlots = user.farmExtraSlots ?? 0;
    const slotCapacity = (0, farmSlots_1.getFarmSlotCapacity)(extraSlots);
    const now = Date.now();
    const metaBotActive = (0, metaBot_1.isMetaBotActive)(user.metaBotExpiresAt, now);
    const metaBotRunning = metaBotActive && (0, metaBot_1.isMetaBotEnabled)(user.metaBotEnabled);
    return {
        success: true,
        message: 'Granja cargada',
        data: {
            nickname: user.nickname ?? nickname,
            farmExtraSlots: extraSlots,
            slotCapacity,
            machineCount: asics.length,
            totalProduction: farm?.totalProduction ?? 0,
            totalEnergyCost: farm?.totalEnergyCost ?? 0,
            metaBotActive,
            metaBotRunning,
            asics,
        },
    };
});
//# sourceMappingURL=publicFarm.js.map