"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.computeAllServerPopulation = computeAllServerPopulation;
const gameServers_1 = require("./config/gameServers");
const firebaseAdmin_1 = require("./firebaseAdmin");
const MAX_USER_DOCS = 2000;
const GAME_SERVERS = ['asia', 'europe', 'latam'];
function nicknameKey(nickname) {
    return nickname.trim().normalize('NFKC').toLocaleLowerCase('und');
}
function userVisibleOnServer(user, serverId) {
    const assigned = user.gameServerId;
    if (assigned && (0, gameServers_1.isGameServerId)(assigned)) {
        return assigned === serverId;
    }
    return true;
}
function emptyBreakdown() {
    return { real: 0, sim: 0, total: 0 };
}
function computeServerBreakdown(serverId, simDocs, realUsers) {
    const byNickname = new Map();
    for (const doc of simDocs) {
        const sim = doc.data();
        if (sim.serverId !== serverId || sim.enabled !== true)
            continue;
        const nickname = sim.nickname?.trim();
        if (!nickname)
            continue;
        byNickname.set(nicknameKey(nickname), true);
    }
    for (const doc of realUsers) {
        const user = doc.data();
        if (!userVisibleOnServer(user, serverId))
            continue;
        const nickname = String(user.nickname ?? '').trim();
        if (!nickname)
            continue;
        byNickname.set(nicknameKey(nickname), false);
    }
    let sim = 0;
    for (const isSim of byNickname.values()) {
        if (isSim)
            sim += 1;
    }
    const total = byNickname.size;
    return { real: total - sim, sim, total };
}
async function computeAllServerPopulation() {
    const [simSnap, usersSnap] = await Promise.all([
        firebaseAdmin_1.db.collection('simPlayers').where('enabled', '==', true).get(),
        firebaseAdmin_1.db.collection('users').limit(MAX_USER_DOCS).get(),
    ]);
    const realUsers = usersSnap.docs.filter((doc) => {
        const user = doc.data();
        return Boolean(user.nickname?.trim()) && user.blocked !== true;
    });
    const byServer = {
        asia: emptyBreakdown(),
        europe: emptyBreakdown(),
        latam: emptyBreakdown(),
    };
    for (const serverId of GAME_SERVERS) {
        byServer[serverId] = computeServerBreakdown(serverId, simSnap.docs, realUsers);
    }
    const totalListedFarms = GAME_SERVERS.reduce((sum, id) => sum + byServer[id].total, 0);
    return {
        byServer,
        uniqueRealPlayers: realUsers.length,
        totalSimPlayers: simSnap.size,
        totalListedFarms,
    };
}
//# sourceMappingURL=serverPopulation.js.map