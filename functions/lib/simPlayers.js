"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.processSimPlayers = exports.getServerPresence = exports.bulkCreateSimPlayers = exports.deleteSimPlayer = exports.updateSimPlayer = exports.createSimPlayer = exports.translateSimPlayerNickname = exports.getSimPlayersAdmin = void 0;
exports.nicknameLookupKey = nicknameLookupKey;
exports.sanitizeSimNickname = sanitizeSimNickname;
exports.refreshServerPresence = refreshServerPresence;
exports.buildSimPublicFarm = buildSimPublicFarm;
const logger_1 = require("firebase-functions/logger");
const scheduler_1 = require("firebase-functions/v2/scheduler");
const callable_1 = require("./callable");
const admin_1 = require("./admin");
const firebaseAdmin_1 = require("./firebaseAdmin");
const security_1 = require("./security");
const machines_1 = require("./machines");
const farmSlots_1 = require("./config/farmSlots");
const metaBot_1 = require("./config/metaBot");
const gameServers_1 = require("./config/gameServers");
const NICKNAME_RE = /^[\p{L}\p{N}_]{3,16}$/u;
const TRANSLATE_TARGETS = {
    zh: 'zh-CN',
    ru: 'ru',
    pl: 'pl',
    ar: 'ar',
    es: 'es',
};
function nicknameLookupKey(nickname) {
    return nickname.trim().normalize('NFKC').toLocaleLowerCase('und');
}
function sanitizeSimNickname(raw) {
    const s = raw
        .trim()
        .replace(/\s+/g, '_')
        .replace(/[^\p{L}\p{N}_]/gu, '');
    const graphemes = [...s];
    if (graphemes.length < 3) {
        throw new callable_1.HttpsError('invalid-argument', 'Nickname too short after translation');
    }
    return graphemes.slice(0, 16).join('');
}
async function translateNicknameText(text, target) {
    const trimmed = text.trim();
    if (!trimmed) {
        throw new callable_1.HttpsError('invalid-argument', 'Text required');
    }
    const dest = TRANSLATE_TARGETS[target];
    const langpair = `auto|${dest}`;
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(trimmed)}&langpair=${langpair}`;
    const resp = await fetch(url);
    if (!resp.ok) {
        throw new callable_1.HttpsError('unavailable', 'Translation service unavailable');
    }
    const json = (await resp.json());
    const translated = json.responseData?.translatedText?.trim();
    if (!translated) {
        throw new callable_1.HttpsError('internal', 'Empty translation result');
    }
    return sanitizeSimNickname(translated);
}
const MACHINE_PRESETS = [
    ['Spark-V1'],
    ['Spark-V1', 'Spark-V1'],
    ['Andromeda-V0'],
    ['Andromeda-V0', 'Nebula-V1'],
    ['Nebula-V1'],
    ['Nebula-V1', 'Nebula-V1'],
    ['Spark-V2', 'Andromeda-V0'],
    ['TitanGrid-V1'],
    ['TitanGrid-V1', 'Spark-V1'],
    ['VoidRunner-V1'],
    ['GenesisPrime-V1'],
    ['Spark-V3', 'Nebula-V2'],
];
const NICKNAME_PREFIXES = ['crypto', 'miner', 'hash', 'node', 'mcm', 'block', 'satoshi', 'alpha', 'beta'];
const NICKNAME_SUFFIXES = ['kai', 'max', 'pro', 'x', '47', '21', '88', '99', 'neo', 'ace'];
function pickRandomMachinePreset() {
    const preset = MACHINE_PRESETS[Math.floor(Math.random() * MACHINE_PRESETS.length)];
    return preset.filter((t) => machines_1.MACHINE_CONFIGS[t]);
}
function pickRandomServer() {
    return gameServers_1.GAME_SERVER_IDS[Math.floor(Math.random() * gameServers_1.GAME_SERVER_IDS.length)];
}
function generateNicknameCandidate(namePrefix) {
    const prefix = (namePrefix?.trim() || NICKNAME_PREFIXES[Math.floor(Math.random() * NICKNAME_PREFIXES.length)])
        .replace(/[^a-zA-Z0-9_]/g, '')
        .slice(0, 8) || 'miner';
    const roll = Math.random();
    if (roll < 0.35) {
        const suffix = NICKNAME_SUFFIXES[Math.floor(Math.random() * NICKNAME_SUFFIXES.length)];
        return `${prefix}_${suffix}`.slice(0, 16);
    }
    const num = Math.floor(Math.random() * 900) + 100;
    if (roll < 0.7) {
        return `${prefix}_${num}`.slice(0, 16);
    }
    return `${prefix}${num}`.slice(0, 16);
}
async function isNicknameTaken(lower) {
    const [usersSnap, simSnap] = await Promise.all([
        firebaseAdmin_1.db.collection('users').where('nicknameLower', '==', lower).limit(1).get(),
        firebaseAdmin_1.db.collection('simPlayers').where('nicknameLower', '==', lower).limit(1).get(),
    ]);
    return !usersSnap.empty || !simSnap.empty;
}
async function assertNicknameAvailable(nickname, excludeId) {
    const trimmed = nickname.trim();
    if (!NICKNAME_RE.test(trimmed)) {
        throw new callable_1.HttpsError('invalid-argument', 'Nickname: 3–16 caracteres (letras, números o _)');
    }
    const lower = nicknameLookupKey(trimmed);
    if (excludeId) {
        const existing = await firebaseAdmin_1.db.collection('simPlayers').doc(excludeId).get();
        if (existing.exists && existing.data().nicknameLower === lower) {
            return trimmed;
        }
    }
    if (await isNicknameTaken(lower)) {
        throw new callable_1.HttpsError('already-exists', 'Nickname already in use');
    }
    return trimmed;
}
async function generateUniqueNickname(namePrefix, maxAttempts = 40) {
    for (let i = 0; i < maxAttempts; i++) {
        const candidate = generateNicknameCandidate(namePrefix);
        if (!NICKNAME_RE.test(candidate))
            continue;
        if (!(await isNicknameTaken(nicknameLookupKey(candidate)))) {
            return candidate;
        }
    }
    throw new callable_1.HttpsError('resource-exhausted', 'Could not generate a unique nickname');
}
async function runAdmin(action, auth, handler) {
    await (0, admin_1.assertIsAdmin)(auth);
    await (0, security_1.enforceAdminRateLimit)(auth.uid, action);
    return handler();
}
async function refreshServerPresence(now = Date.now()) {
    const counts = { asia: 0, europe: 0, latam: 0 };
    const snap = await firebaseAdmin_1.db.collection('simPlayers').where('enabled', '==', true).get();
    snap.forEach((doc) => {
        const serverId = doc.data().serverId;
        if ((0, gameServers_1.isGameServerId)(serverId)) {
            counts[serverId] += 1;
        }
    });
    const presence = {
        asia: {
            simCount: counts.asia,
            loadPercent: (0, gameServers_1.computeServerLoadPercent)('asia', counts.asia, now),
        },
        europe: {
            simCount: counts.europe,
            loadPercent: (0, gameServers_1.computeServerLoadPercent)('europe', counts.europe, now),
        },
        latam: {
            simCount: counts.latam,
            loadPercent: (0, gameServers_1.computeServerLoadPercent)('latam', counts.latam, now),
        },
        updatedAt: now,
    };
    await firebaseAdmin_1.db.collection('config').doc('serverPresence').set(presence);
    return presence;
}
function hashSeed(input) {
    let h = 0;
    for (let i = 0; i < input.length; i++) {
        h = (h * 31 + input.charCodeAt(i)) | 0;
    }
    return Math.abs(h);
}
function buildSimPublicFarm(sim, displayNickname) {
    const now = Date.now();
    const seed = hashSeed(sim.nicknameLower);
    const extraSlots = sim.farmExtraSlots ?? 0;
    const slotCapacity = (0, farmSlots_1.getFarmSlotCapacity)(extraSlots);
    const types = (sim.machineTypes ?? []).filter((t) => machines_1.MACHINE_CONFIGS[t]);
    const asics = types.map((type, idx) => {
        const cfg = machines_1.MACHINE_CONFIGS[type];
        const offset = (seed + idx * 17) % 5;
        const durability = 72 + ((seed + idx * 11) % 24);
        const claimOffset = metaBot_1.ONE_DAY_MS * (0.2 + ((seed + idx) % 8) * 0.1);
        const machineNow = now - offset * 3600000;
        return {
            id: `sim-${sim.nicknameLower}-${idx}-${type}`,
            type,
            level: cfg.level,
            status: 'active',
            durability,
            maxDurability: 100,
            energyCost: cfg.energyCost,
            production: cfg.production,
            lastClaim: machineNow - claimOffset,
            lastEnergyPaid: machineNow,
            disasterPaused: false,
            profitMultiplier: 1,
        };
    });
    const active = asics.filter((a) => a.status === 'active');
    const totalProduction = active.reduce((s, a) => s + a.production, 0);
    const totalEnergyCost = active.reduce((s, a) => s + a.energyCost, 0);
    const metaBotActive = sim.metaBotActive === true;
    const metaBotRunning = metaBotActive;
    return {
        nickname: displayNickname,
        farmExtraSlots: extraSlots,
        slotCapacity,
        machineCount: asics.length,
        totalProduction,
        totalEnergyCost,
        metaBotActive,
        metaBotRunning,
        asics,
    };
}
async function logSimAdminAction(action, adminUid, payload) {
    await firebaseAdmin_1.db.collection('admin_logs').add({
        action,
        adminUid,
        ...payload,
        createdAt: Date.now(),
    });
}
exports.getSimPlayersAdmin = (0, callable_1.legacyOnCall)(async (_data, auth) => {
    return runAdmin('getSimPlayersAdmin', auth, async () => {
        const snap = await firebaseAdmin_1.db.collection('simPlayers').orderBy('createdAt', 'desc').get();
        const players = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
        const countsByServer = { asia: 0, europe: 0, latam: 0 };
        let enabledCount = 0;
        for (const p of players) {
            if (p.enabled) {
                enabledCount += 1;
                if ((0, gameServers_1.isGameServerId)(p.serverId))
                    countsByServer[p.serverId] += 1;
            }
        }
        return {
            success: true,
            data: {
                players,
                countsByServer,
                enabledCount,
                totalCount: players.length,
            },
        };
    });
});
exports.translateSimPlayerNickname = (0, callable_1.legacyOnCall)(async (data, auth) => {
    return runAdmin('translateSimPlayerNickname', auth, async () => {
        const text = String(data?.text ?? '');
        const target = String(data?.target ?? '');
        if (!(target in TRANSLATE_TARGETS)) {
            throw new callable_1.HttpsError('invalid-argument', 'Invalid target language');
        }
        const nickname = await translateNicknameText(text, target);
        return { success: true, data: { nickname } };
    });
});
exports.createSimPlayer = (0, callable_1.legacyOnCall)(async (data, auth) => {
    return runAdmin('createSimPlayer', auth, async () => {
        const nickname = await assertNicknameAvailable(String(data?.nickname ?? ''));
        const serverId = String(data?.serverId ?? '');
        if (!(0, gameServers_1.isGameServerId)(serverId)) {
            throw new callable_1.HttpsError('invalid-argument', 'Invalid serverId');
        }
        const machineTypes = Array.isArray(data?.machineTypes)
            ? data.machineTypes.filter((t) => machines_1.MACHINE_CONFIGS[t])
            : pickRandomMachinePreset();
        if (!machineTypes.length) {
            throw new callable_1.HttpsError('invalid-argument', 'At least one valid machine type required');
        }
        const now = Date.now();
        const doc = {
            nickname,
            nicknameLower: nicknameLookupKey(nickname),
            serverId,
            enabled: data?.enabled !== false,
            machineTypes,
            metaBotActive: data?.metaBotActive === true,
            lastActiveAt: now - Math.floor(Math.random() * metaBot_1.ONE_DAY_MS),
            createdAt: now,
            updatedAt: now,
            createdBy: auth.uid,
        };
        const ref = await firebaseAdmin_1.db.collection('simPlayers').add(doc);
        await refreshServerPresence(now);
        await logSimAdminAction('create_sim_player', auth.uid, { simPlayerId: ref.id, nickname });
        return { success: true, data: { id: ref.id, ...doc } };
    });
});
exports.updateSimPlayer = (0, callable_1.legacyOnCall)(async (data, auth) => {
    return runAdmin('updateSimPlayer', auth, async () => {
        const id = String(data?.id ?? '').trim();
        if (!id)
            throw new callable_1.HttpsError('invalid-argument', 'Missing id');
        const ref = firebaseAdmin_1.db.collection('simPlayers').doc(id);
        const snap = await ref.get();
        if (!snap.exists)
            throw new callable_1.HttpsError('not-found', 'Sim player not found');
        const patch = { updatedAt: Date.now() };
        if (data?.nickname != null) {
            const nickname = await assertNicknameAvailable(String(data.nickname), id);
            patch.nickname = nickname;
            patch.nicknameLower = nicknameLookupKey(nickname);
        }
        if (data?.serverId != null) {
            const serverId = String(data.serverId);
            if (!(0, gameServers_1.isGameServerId)(serverId)) {
                throw new callable_1.HttpsError('invalid-argument', 'Invalid serverId');
            }
            patch.serverId = serverId;
        }
        if (data?.enabled != null)
            patch.enabled = data.enabled === true;
        if (data?.nationality != null)
            patch.nationality = String(data.nationality);
        if (data?.machineTypes != null) {
            const machineTypes = data.machineTypes.filter((t) => machines_1.MACHINE_CONFIGS[t]);
            if (!machineTypes.length) {
                throw new callable_1.HttpsError('invalid-argument', 'At least one valid machine type required');
            }
            patch.machineTypes = machineTypes;
        }
        if (data?.farmExtraSlots != null) {
            patch.farmExtraSlots = Math.max(0, Math.floor(Number(data.farmExtraSlots)));
        }
        if (data?.metaBotActive != null)
            patch.metaBotActive = data.metaBotActive === true;
        if (data?.lastActiveAt != null)
            patch.lastActiveAt = Number(data.lastActiveAt);
        await ref.update(patch);
        await refreshServerPresence();
        await logSimAdminAction('update_sim_player', auth.uid, { simPlayerId: id, patch });
        const updated = await ref.get();
        return { success: true, data: { id, ...updated.data() } };
    });
});
exports.deleteSimPlayer = (0, callable_1.legacyOnCall)(async (data, auth) => {
    return runAdmin('deleteSimPlayer', auth, async () => {
        const id = String(data?.id ?? '').trim();
        if (!id)
            throw new callable_1.HttpsError('invalid-argument', 'Missing id');
        const ref = firebaseAdmin_1.db.collection('simPlayers').doc(id);
        const snap = await ref.get();
        if (!snap.exists)
            throw new callable_1.HttpsError('not-found', 'Sim player not found');
        const existing = snap.data();
        await ref.delete();
        await refreshServerPresence();
        await logSimAdminAction('delete_sim_player', auth.uid, {
            simPlayerId: id,
            nickname: existing.nickname,
        });
        return { success: true, data: { id } };
    });
});
exports.bulkCreateSimPlayers = (0, callable_1.legacyOnCall)(async (data, auth) => {
    return runAdmin('bulkCreateSimPlayers', auth, async () => {
        const count = Math.min(100, Math.max(1, Math.floor(Number(data?.count) || 1)));
        const serverIdInput = data?.serverId != null ? String(data.serverId) : null;
        if (serverIdInput && !(0, gameServers_1.isGameServerId)(serverIdInput)) {
            throw new callable_1.HttpsError('invalid-argument', 'Invalid serverId');
        }
        const namePrefix = data?.namePrefix != null ? String(data.namePrefix) : undefined;
        const now = Date.now();
        const created = [];
        const batch = firebaseAdmin_1.db.batch();
        for (let i = 0; i < count; i++) {
            const nickname = await generateUniqueNickname(namePrefix);
            const serverId = serverIdInput ?? pickRandomServer();
            const machineTypes = pickRandomMachinePreset();
            const ref = firebaseAdmin_1.db.collection('simPlayers').doc();
            const doc = {
                nickname,
                nicknameLower: nicknameLookupKey(nickname),
                serverId,
                enabled: true,
                machineTypes,
                metaBotActive: Math.random() < 0.25,
                lastActiveAt: now - Math.floor(Math.random() * metaBot_1.ONE_DAY_MS * 3),
                createdAt: now,
                updatedAt: now,
                createdBy: auth.uid,
            };
            batch.set(ref, doc);
            created.push({ id: ref.id, ...doc });
        }
        await batch.commit();
        await refreshServerPresence(now);
        await logSimAdminAction('bulk_create_sim_players', auth.uid, { count: created.length });
        return { success: true, data: { created, count: created.length } };
    });
});
exports.getServerPresence = (0, callable_1.openOnCall)('getServerPresence', async () => {
    const snap = await firebaseAdmin_1.db.collection('config').doc('serverPresence').get();
    if (snap.exists) {
        return { success: true, data: snap.data() };
    }
    const now = Date.now();
    const fallback = {
        asia: { simCount: 0, loadPercent: (0, gameServers_1.computeServerLoadPercent)('asia', 0, now) },
        europe: { simCount: 0, loadPercent: (0, gameServers_1.computeServerLoadPercent)('europe', 0, now) },
        latam: { simCount: 0, loadPercent: (0, gameServers_1.computeServerLoadPercent)('latam', 0, now) },
        updatedAt: now,
    };
    return { success: true, data: fallback };
});
exports.processSimPlayers = (0, scheduler_1.onSchedule)({
    schedule: 'every 2 hours',
    region: 'us-central1',
}, async () => {
    const now = Date.now();
    const snap = await firebaseAdmin_1.db.collection('simPlayers').where('enabled', '==', true).get();
    if (snap.empty) {
        await refreshServerPresence(now);
        return;
    }
    const toJitter = Math.max(1, Math.ceil(snap.size * 0.35));
    const docs = [...snap.docs];
    for (let i = docs.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [docs[i], docs[j]] = [docs[j], docs[i]];
    }
    const batch = firebaseAdmin_1.db.batch();
    for (let i = 0; i < toJitter && i < docs.length; i++) {
        const ref = docs[i].ref;
        const jitterMs = Math.floor(Math.random() * metaBot_1.ONE_DAY_MS * 2);
        batch.update(ref, { lastActiveAt: now - jitterMs, updatedAt: now });
    }
    await batch.commit();
    await refreshServerPresence(now);
    logger_1.logger.info('processSimPlayers completed', { jittered: toJitter, total: snap.size });
});
//# sourceMappingURL=simPlayers.js.map