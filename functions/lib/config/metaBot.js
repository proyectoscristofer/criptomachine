"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ONE_DAY_MS = exports.META_BOT_PERMANENT_EXPIRY = exports.META_BOT_DAILY_FEE_RATE = void 0;
exports.calcMetaBotDailyFee = calcMetaBotDailyFee;
exports.isMetaBotActive = isMetaBotActive;
exports.isMetaBotEnabled = isMetaBotEnabled;
exports.META_BOT_DAILY_FEE_RATE = 0.05;
exports.META_BOT_PERMANENT_EXPIRY = 9999999999999;
exports.ONE_DAY_MS = 24 * 60 * 60 * 1000;
function calcMetaBotDailyFee(totalProduction) {
    return Math.round(totalProduction * exports.META_BOT_DAILY_FEE_RATE * 100) / 100;
}
function isMetaBotActive(expiresAt, now = Date.now()) {
    return expiresAt != null && expiresAt > now;
}
function isMetaBotEnabled(enabled) {
    return enabled !== false;
}
//# sourceMappingURL=metaBot.js.map