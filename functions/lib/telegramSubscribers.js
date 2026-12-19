"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isValidTelegramChatId = isValidTelegramChatId;
exports.getTelegramSubscriberChatIds = getTelegramSubscriberChatIds;
exports.addTelegramSubscriber = addTelegramSubscriber;
exports.removeTelegramSubscriber = removeTelegramSubscriber;
const v2_1 = require("firebase-functions/v2");
const firebaseAdmin_1 = require("./firebaseAdmin");
const TELEGRAM_CONFIG_DOC = 'config/telegram';
const CACHE_TTL_MS = 30000;
let cachedSubscriberIds = [];
let cacheExpiresAt = 0;
function invalidateSubscriberCache() {
    cacheExpiresAt = 0;
    cachedSubscriberIds = [];
}
function isValidTelegramChatId(value) {
    return /^-?\d{5,20}$/.test(value.trim());
}
async function getTelegramSubscriberChatIds() {
    const now = Date.now();
    if (now < cacheExpiresAt) {
        return [...cachedSubscriberIds];
    }
    try {
        const snap = await firebaseAdmin_1.db.doc(TELEGRAM_CONFIG_DOC).get();
        const data = snap.data();
        const ids = Array.isArray(data?.subscriberChatIds)
            ? data.subscriberChatIds.filter((id) => typeof id === 'string' && isValidTelegramChatId(id))
            : [];
        cachedSubscriberIds = [...new Set(ids)];
        cacheExpiresAt = now + CACHE_TTL_MS;
        return [...cachedSubscriberIds];
    }
    catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        v2_1.logger.warn('getTelegramSubscriberChatIds failed', { msg });
        return [...cachedSubscriberIds];
    }
}
async function addTelegramSubscriber(chatId, addedByChatId) {
    const normalized = chatId.trim();
    if (!isValidTelegramChatId(normalized)) {
        return { ok: false, error: 'ID inválido' };
    }
    const ref = firebaseAdmin_1.db.doc(TELEGRAM_CONFIG_DOC);
    const now = Date.now();
    const result = await firebaseAdmin_1.db.runTransaction(async (tx) => {
        const snap = await tx.get(ref);
        const data = snap.data();
        const current = Array.isArray(data?.subscriberChatIds)
            ? data.subscriberChatIds.filter((id) => typeof id === 'string' && isValidTelegramChatId(id))
            : [];
        if (current.includes(normalized)) {
            return { chatIds: current, alreadyExists: true };
        }
        const chatIds = [...current, normalized];
        tx.set(ref, {
            subscriberChatIds: chatIds,
            updatedAt: now,
            updatedByChatId: addedByChatId,
        }, { merge: true });
        return { chatIds, alreadyExists: false };
    });
    invalidateSubscriberCache();
    if (result.alreadyExists) {
        return { ok: false, error: 'already_exists' };
    }
    return { ok: true, chatIds: result.chatIds };
}
async function removeTelegramSubscriber(chatId) {
    const normalized = chatId.trim();
    if (!isValidTelegramChatId(normalized)) {
        return { ok: false, error: 'ID inválido' };
    }
    const ref = firebaseAdmin_1.db.doc(TELEGRAM_CONFIG_DOC);
    const now = Date.now();
    const result = await firebaseAdmin_1.db.runTransaction(async (tx) => {
        const snap = await tx.get(ref);
        const data = snap.data();
        const current = Array.isArray(data?.subscriberChatIds)
            ? data.subscriberChatIds.filter((id) => typeof id === 'string' && isValidTelegramChatId(id))
            : [];
        if (!current.includes(normalized)) {
            return { chatIds: current, removed: false };
        }
        const chatIds = current.filter((id) => id !== normalized);
        tx.set(ref, {
            subscriberChatIds: chatIds,
            updatedAt: now,
        }, { merge: true });
        return { chatIds, removed: true };
    });
    invalidateSubscriberCache();
    if (!result.removed) {
        return { ok: false, error: 'not_found' };
    }
    return { ok: true, chatIds: result.chatIds };
}
//# sourceMappingURL=telegramSubscribers.js.map