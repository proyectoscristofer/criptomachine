"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getServerLeaderboard = exports.syncGameServer = void 0;
const logger_1 = require("firebase-functions/logger");
const callable_1 = require("./callable");
const gameServers_1 = require("./config/gameServers");
const metaBot_1 = require("./config/metaBot");
const firebaseAdmin_1 = require("./firebaseAdmin");
const simPlayerFarm_1 = require("./simPlayerFarm");
const MAX_USER_DOCS = 2000;
const FARM_BATCH_SIZE = 100;
const LEADERBOARD_TOP_N = 100;
function nicknameKey(nickname) {
    return nickname.trim().normalize('NFKC').toLocaleLowerCase('und');
}
function simCandidate(sim) {
    const nickname = sim.nickname?.trim();
    if (!nickname)
        return null;
    const farm = (0, simPlayerFarm_1.resolveSimFarmForDisplay)(sim);
    return {
        nickname,
        nicknameLower: nicknameKey(nickname),
        isSim: true,
        totalProduction: farm.totalProduction,
        machineCount: farm.machineTypes.length,
        metaBotActive: sim.metaBotActive === true,
    };
}
function compareCandidates(a, b) {
    if (b.totalProduction !== a.totalProduction) {
        return b.totalProduction - a.totalProduction;
    }
    if (b.machineCount !== a.machineCount) {
        return b.machineCount - a.machineCount;
    }
    return a.nickname.localeCompare(b.nickname, undefined, { sensitivity: 'base' });
}
function upsertCandidate(map, candidate) {
    const existing = map.get(candidate.nicknameLower);
    if (!existing) {
        map.set(candidate.nicknameLower, candidate);
        return;
    }
    if (existing.isSim && !candidate.isSim) {
        map.set(candidate.nicknameLower, candidate);
    }
}
function userVisibleOnServer(user, serverId) {
    const assigned = user.gameServerId;
    if (assigned && (0, gameServers_1.isGameServerId)(assigned)) {
        return assigned === serverId;
    }
    return true;
}
async function loadFarmStatsByUid(uids) {
    const stats = new Map();
    if (!uids.length)
        return stats;
    for (let i = 0; i < uids.length; i += FARM_BATCH_SIZE) {
        const chunk = uids.slice(i, i + FARM_BATCH_SIZE);
        const refs = chunk.map((uid) => firebaseAdmin_1.db.collection('farms').doc(uid));
        const snaps = await firebaseAdmin_1.db.getAll(...refs);
        for (let j = 0; j < chunk.length; j++) {
            const farm = snaps[j].exists ? snaps[j].data() : null;
            const asics = (farm?.asics ?? []);
            stats.set(chunk[j], {
                totalProduction: Number(farm?.totalProduction ?? 0),
                machineCount: asics.length,
            });
        }
    }
    return stats;
}
exports.syncGameServer = (0, callable_1.userOnCall)(async (data, auth) => {
    const serverId = String(data?.serverId ?? '');
    if (!(0, gameServers_1.isGameServerId)(serverId)) {
        throw new callable_1.HttpsError('invalid-argument', 'Invalid serverId');
    }
    const now = Date.now();
    await firebaseAdmin_1.db.collection('users').doc(auth.uid).set({
        gameServerId: serverId,
        gameServerUpdatedAt: now,
        updatedAt: now,
    }, { merge: true });
    return { success: true, message: 'Server synced' };
});
exports.getServerLeaderboard = (0, callable_1.userOnCall)(async (data, auth) => {
    const serverId = String(data?.serverId ?? '');
    if (!(0, gameServers_1.isGameServerId)(serverId)) {
        throw new callable_1.HttpsError('invalid-argument', 'Invalid serverId');
    }
    const byNickname = new Map();
    const now = Date.now();
    const simSnap = await firebaseAdmin_1.db
        .collection('simPlayers')
        .where('serverId', '==', serverId)
        .where('enabled', '==', true)
        .get();
    for (const doc of simSnap.docs) {
        const entry = simCandidate(doc.data());
        if (entry)
            upsertCandidate(byNickname, entry);
    }
    const usersSnap = await firebaseAdmin_1.db.collection('users').limit(MAX_USER_DOCS).get();
    const realUsers = usersSnap.docs.filter((doc) => {
        const user = doc.data();
        if (!user.nickname?.trim() || user.blocked === true)
            return false;
        return userVisibleOnServer(user, serverId);
    });
    if (realUsers.length > 0) {
        const farmStats = await loadFarmStatsByUid(realUsers.map((doc) => doc.id));
        for (const doc of realUsers) {
            const user = doc.data();
            const nickname = String(user.nickname).trim();
            const stats = farmStats.get(doc.id) ?? { totalProduction: 0, machineCount: 0 };
            upsertCandidate(byNickname, {
                nickname,
                nicknameLower: nicknameKey(nickname),
                isSim: false,
                totalProduction: stats.totalProduction,
                machineCount: stats.machineCount,
                metaBotActive: (0, metaBot_1.isMetaBotActive)(user.metaBotExpiresAt, now),
            });
        }
    }
    const candidates = [...byNickname.values()].sort(compareCandidates);
    const totalBots = candidates.filter((c) => c.isSim).length;
    const totalRealPlayers = candidates.length - totalBots;
    const topCandidates = candidates.slice(0, LEADERBOARD_TOP_N);
    const entries = topCandidates.map((entry, index) => ({
        rank: index + 1,
        nickname: entry.nickname,
        isSim: entry.isSim,
        totalProduction: entry.totalProduction,
        machineCount: entry.machineCount,
        metaBotActive: entry.metaBotActive,
    }));
    const meSnap = await firebaseAdmin_1.db.collection('users').doc(auth.uid).get();
    const myNickname = meSnap.data()?.nickname;
    let myRank = null;
    if (myNickname?.trim()) {
        const lower = nicknameKey(myNickname);
        const idx = candidates.findIndex((c) => c.nicknameLower === lower);
        if (idx >= 0)
            myRank = idx + 1;
    }
    logger_1.logger.info('getServerLeaderboard', {
        serverId,
        simDocs: simSnap.size,
        realUsers: realUsers.length,
        totalEntries: candidates.length,
        returnedEntries: entries.length,
    });
    return {
        success: true,
        message: 'Leaderboard loaded',
        data: {
            serverId: serverId,
            entries,
            myRank,
            totalPlayers: candidates.length,
            totalRealPlayers,
            totalBots,
            updatedAt: now,
        },
    };
}, { timeoutSeconds: 120, memory: '512MiB' });
//# sourceMappingURL=serverLeaderboard.js.map