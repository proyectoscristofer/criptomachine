"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BASE_LOAD = exports.LOAD_CAP = exports.GAME_SERVER_IDS = void 0;
exports.hourWiggle = hourWiggle;
exports.computeServerLoadPercent = computeServerLoadPercent;
exports.isGameServerId = isGameServerId;
exports.GAME_SERVER_IDS = ['asia', 'europe', 'latam'];
exports.LOAD_CAP = {
    asia: 60,
    europe: 26,
    latam: 26,
};
exports.BASE_LOAD = {
    asia: 47,
    europe: 14,
    latam: 11,
};
function hourWiggle(serverId, now = Date.now()) {
    const hour = new Date(now).getUTCHours();
    const seed = serverId.charCodeAt(0) + hour * 7;
    return Math.sin(seed * 0.41) * 3 + Math.cos(seed * 0.17) * 2;
}
function computeServerLoadPercent(serverId, simCount, now = Date.now()) {
    const cap = exports.LOAD_CAP[serverId];
    const floor = 6;
    const raw = exports.BASE_LOAD[serverId] + simCount * 0.8 + hourWiggle(serverId, now);
    return Math.round(Math.min(cap, Math.max(floor, raw)));
}
function isGameServerId(value) {
    return value === 'asia' || value === 'europe' || value === 'latam';
}
//# sourceMappingURL=gameServers.js.map