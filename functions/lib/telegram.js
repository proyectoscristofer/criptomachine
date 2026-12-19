"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TELEGRAM_SECRETS = void 0;
exports.parseTelegramChatIds = parseTelegramChatIds;
exports.getTelegramAdminChatIds = getTelegramAdminChatIds;
exports.getTelegramChatIds = getTelegramChatIds;
exports.isTelegramAdminChatId = isTelegramAdminChatId;
exports.getAllTelegramNotificationChatIds = getAllTelegramNotificationChatIds;
exports.isTelegramConfigured = isTelegramConfigured;
exports.isTelegramBotConfigured = isTelegramBotConfigured;
exports.isTelegramTriggerAuthorized = isTelegramTriggerAuthorized;
exports.sendTelegramHtmlToSingleChat = sendTelegramHtmlToSingleChat;
exports.sendTelegramHtml = sendTelegramHtml;
const v2_1 = require("firebase-functions/v2");
const telegramSubscribers_1 = require("./telegramSubscribers");
exports.TELEGRAM_SECRETS = ['TELEGRAM_BOT_TOKEN', 'TELEGRAM_CHAT_ID'];
/** Comas, punto y coma o saltos de línea entre IDs. Ej: `123456,-987654321` */
function parseTelegramChatIds(raw) {
    if (!raw?.trim())
        return [];
    const ids = raw
        .split(/[,;\s]+/)
        .map((id) => id.trim())
        .filter(Boolean);
    return [...new Set(ids)];
}
/** IDs en secret (admins bootstrap + siempre reciben alertas). */
function getTelegramAdminChatIds() {
    return parseTelegramChatIds(process.env.TELEGRAM_CHAT_ID);
}
/** @deprecated Usar getAllTelegramNotificationChatIds(). */
function getTelegramChatIds() {
    return getTelegramAdminChatIds();
}
function isTelegramAdminChatId(chatId) {
    const trimmed = chatId.trim();
    if (!trimmed)
        return false;
    return getTelegramAdminChatIds().includes(trimmed);
}
async function getAllTelegramNotificationChatIds() {
    const envIds = getTelegramAdminChatIds();
    const storedIds = await (0, telegramSubscribers_1.getTelegramSubscriberChatIds)();
    return [...new Set([...envIds, ...storedIds])];
}
async function isTelegramConfigured() {
    if (!process.env.TELEGRAM_BOT_TOKEN?.trim())
        return false;
    const ids = await getAllTelegramNotificationChatIds();
    return ids.length > 0;
}
function isTelegramBotConfigured() {
    return Boolean(process.env.TELEGRAM_BOT_TOKEN?.trim());
}
/** Valida el header `x-telegram-trigger` contra un admin configurado. */
function isTelegramTriggerAuthorized(key) {
    return isTelegramAdminChatId(key);
}
async function sendTelegramHtmlToChat(token, chatId, text) {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            chat_id: chatId,
            text: text.slice(0, 4096),
            parse_mode: 'HTML',
            disable_web_page_preview: true,
        }),
    });
    if (!res.ok) {
        const body = await res.text();
        v2_1.logger.warn('sendTelegramHtml failed', {
            chatId,
            status: res.status,
            body: body.slice(0, 300),
        });
        return false;
    }
    return true;
}
async function sendTelegramHtmlToSingleChat(chatId, text) {
    const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
    if (!token || !chatId.trim())
        return false;
    return sendTelegramHtmlToChat(token, chatId.trim(), text);
}
async function sendTelegramHtml(text) {
    const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
    const chatIds = await getAllTelegramNotificationChatIds();
    if (!token || chatIds.length === 0)
        return false;
    const results = await Promise.all(chatIds.map((chatId) => sendTelegramHtmlToChat(token, chatId, text)));
    return results.some(Boolean);
}
//# sourceMappingURL=telegram.js.map