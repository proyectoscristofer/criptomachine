"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.telegramBotWebhook = void 0;
const https_1 = require("firebase-functions/v2/https");
const v2_1 = require("firebase-functions/v2");
const telegram_1 = require("./telegram");
const telegramSubscribers_1 = require("./telegramSubscribers");
function escapeHtml(value) {
    return value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}
function isStartCommand(text) {
    if (!text)
        return false;
    return /^\/start(?:@\w+)?(?:\s|$)/i.test(text.trim());
}
function isStopCommand(text) {
    if (!text)
        return false;
    return /^\/(?:stop|baja|unsubscribe)(?:@\w+)?(?:\s|$)/i.test(text.trim());
}
function extractChatIdFromText(text) {
    const trimmed = text.trim();
    const addMatch = trimmed.match(/^\/(?:add|agregar)\s+(-?\d{5,20})$/i);
    if (addMatch)
        return addMatch[1];
    const removeMatch = trimmed.match(/^\/(?:remove|quitar|eliminar)\s+(-?\d{5,20})$/i);
    if (removeMatch)
        return removeMatch[1];
    if (/^-?\d{5,20}$/.test(trimmed))
        return trimmed;
    return null;
}
function buildWelcomeMessage(chat, from) {
    const chatId = chat.id != null ? String(chat.id) : '—';
    const name = from?.first_name?.trim() || from?.username?.trim() || 'there';
    const isGroup = chat.type === 'group' || chat.type === 'supergroup';
    const lines = [
        `👋 <b>¡Bienvenido a Meta Crypto Machine!</b>`,
        '',
        `Hola, ${escapeHtml(name)}.`,
        '',
        isGroup
            ? 'Este bot puede enviar alertas administrativas a este grupo cuando su ID esté configurado.'
            : 'Has activado el bot de notificaciones administrativas de MCM.',
        '',
        `<b>Tu Chat ID</b>:`,
        `<code>${escapeHtml(chatId)}</code>`,
        '',
        'Comparte este ID con el administrador para recibir alertas de depósitos, retiros y reportes.',
        '',
        'Para dejar de recibir alertas: <code>/stop</code>',
    ];
    if (isGroup && chat.title) {
        lines.splice(3, 0, `Grupo: <b>${escapeHtml(chat.title)}</b>`, '');
    }
    return lines.join('\n');
}
function buildAdminHelpMessage() {
    return [
        '🛠 <b>Panel admin Telegram</b>',
        '',
        'Comandos disponibles:',
        '• Envía un <b>Chat ID</b> (solo números) para añadirlo',
        '• <code>/add 123456789</code> — añadir suscriptor',
        '• <code>/remove 123456789</code> — quitar suscriptor',
        '• <code>/list</code> — ver suscriptores en Firebase',
        '• <code>/help</code> — esta ayuda',
        '',
        'Cualquier usuario puede darse de baja con <code>/stop</code>.',
        'Los IDs en el secreto <code>TELEGRAM_CHAT_ID</code> son admins fijos y siempre reciben alertas.',
        'Los que añadas aquí se guardan en Firestore (<code>config/telegram</code>).',
    ].join('\n');
}
async function buildListMessage() {
    const [stored, all] = await Promise.all([
        (0, telegramSubscribers_1.getTelegramSubscriberChatIds)(),
        (0, telegram_1.getAllTelegramNotificationChatIds)(),
    ]);
    const admins = (0, telegram_1.getTelegramAdminChatIds)();
    const lines = [
        '📋 <b>Suscriptores Telegram</b>',
        '',
        `<b>Admins (secreto)</b> · ${admins.length}:`,
        admins.length > 0
            ? admins.map((id) => `• <code>${escapeHtml(id)}</code>`).join('\n')
            : '• <i>ninguno</i>',
        '',
        `<b>Firebase</b> · ${stored.length}:`,
        stored.length > 0
            ? stored.map((id) => `• <code>${escapeHtml(id)}</code>`).join('\n')
            : '• <i>ninguno</i>',
        '',
        `<b>Total que recibe alertas</b>: ${all.length}`,
    ];
    return lines.join('\n');
}
async function reply(chatId, text) {
    const sent = await (0, telegram_1.sendTelegramHtmlToSingleChat)(chatId, text);
    if (!sent) {
        v2_1.logger.warn('telegramBotWebhook reply failed', { chatId });
    }
}
async function handleMessage(message) {
    if (!message.chat?.id)
        return;
    const replyChatId = String(message.chat.id);
    const actorChatId = message.from?.id != null ? String(message.from.id) : replyChatId;
    const text = message.text?.trim() ?? '';
    if (!text)
        return;
    if (isStartCommand(text)) {
        await reply(replyChatId, buildWelcomeMessage(message.chat, message.from));
        if ((0, telegram_1.isTelegramAdminChatId)(actorChatId)) {
            await reply(replyChatId, buildAdminHelpMessage());
        }
        return;
    }
    if (isStopCommand(text)) {
        const unsubscribeChatId = replyChatId;
        const isFixedAdmin = (0, telegram_1.isTelegramAdminChatId)(unsubscribeChatId);
        const result = await (0, telegramSubscribers_1.removeTelegramSubscriber)(unsubscribeChatId);
        if (result.ok) {
            const lines = [
                '🔕 <b>Notificaciones desactivadas</b>',
                '',
                `Se eliminó <code>${escapeHtml(unsubscribeChatId)}</code> de Firebase.`,
                'Ya no recibirás alertas de depósitos, retiros ni reportes.',
            ];
            if (isFixedAdmin) {
                lines.push('', '⚠️ Tu ID sigue como <b>admin fijo</b> en la configuración del servidor.', 'Seguirás recibiendo alertas hasta que un admin quite tu ID del secreto.');
            }
            else {
                lines.push('', 'Para volver a suscribirte, pide al admin que añada tu Chat ID.');
            }
            await reply(replyChatId, lines.join('\n'));
            return;
        }
        if (result.error === 'not_found') {
            if (isFixedAdmin) {
                await reply(replyChatId, [
                    'ℹ️ No estabas en la lista de Firebase.',
                    '',
                    'Tu ID es <b>admin fijo</b> y seguirás recibiendo alertas.',
                    'Para dejarlas del todo, un admin debe quitar tu ID del secreto del servidor.',
                ].join('\n'));
            }
            else {
                await reply(replyChatId, 'ℹ️ No estabas suscrito a las alertas.\n\nEnvía <code>/start</code> para ver tu Chat ID.');
            }
            return;
        }
        await reply(replyChatId, `⚠️ ${escapeHtml(result.error)}`);
        return;
    }
    const isAdmin = (0, telegram_1.isTelegramAdminChatId)(actorChatId);
    if (text === '/help' || text === '/ayuda') {
        if (!isAdmin) {
            await reply(replyChatId, '⛔ Solo administradores pueden usar comandos de gestión.\n\nEnvía <code>/start</code> para ver tu Chat ID.');
            return;
        }
        await reply(replyChatId, buildAdminHelpMessage());
        return;
    }
    if (text === '/list' || text === '/lista') {
        if (!isAdmin) {
            await reply(replyChatId, '⛔ No autorizado.');
            return;
        }
        await reply(replyChatId, await buildListMessage());
        return;
    }
    const targetChatId = extractChatIdFromText(text);
    const isRemove = /^\/(?:remove|quitar|eliminar)\s+-?\d{5,20}$/i.test(text) ||
        (targetChatId != null && /^\/(?:remove|quitar|eliminar)/i.test(text));
    if (isRemove && targetChatId) {
        if (!isAdmin) {
            await reply(replyChatId, '⛔ No autorizado.');
            return;
        }
        const result = await (0, telegramSubscribers_1.removeTelegramSubscriber)(targetChatId);
        if (!result.ok) {
            await reply(replyChatId, result.error === 'not_found'
                ? `⚠️ El ID <code>${escapeHtml(targetChatId)}</code> no está en Firebase.`
                : `⚠️ ${escapeHtml(result.error)}`);
            return;
        }
        await reply(replyChatId, `✅ Eliminado <code>${escapeHtml(targetChatId)}</code>.\n\nSuscripciones en Firebase: ${result.chatIds.length}`);
        return;
    }
    if (targetChatId && (0, telegramSubscribers_1.isValidTelegramChatId)(targetChatId)) {
        if (!isAdmin) {
            await reply(replyChatId, '⛔ Solo administradores pueden añadir suscriptores.\n\nEnvía <code>/start</code> para ver tu Chat ID.');
            return;
        }
        const result = await (0, telegramSubscribers_1.addTelegramSubscriber)(targetChatId, actorChatId);
        if (!result.ok) {
            await reply(replyChatId, result.error === 'already_exists'
                ? `ℹ️ El ID <code>${escapeHtml(targetChatId)}</code> ya estaba registrado.`
                : `⚠️ ${escapeHtml(result.error)}`);
            return;
        }
        await reply(replyChatId, [
            `✅ <b>Chat ID añadido a Firebase</b>`,
            '',
            `<code>${escapeHtml(targetChatId)}</code>`,
            '',
            `Suscripciones en Firebase: ${result.chatIds.length}`,
            'Recibirá alertas de depósitos, retiros y reportes.',
        ].join('\n'));
        return;
    }
    if (isAdmin && text.startsWith('/')) {
        await reply(replyChatId, '⚠️ Comando no reconocido. Usa <code>/help</code> o envía un Chat ID numérico.');
    }
}
exports.telegramBotWebhook = (0, https_1.onRequest)({
    cors: false,
    invoker: 'public',
    region: 'us-central1',
    secrets: [...telegram_1.TELEGRAM_SECRETS],
}, async (req, res) => {
    if (req.method !== 'POST') {
        res.status(405).send('POST only');
        return;
    }
    if (!(0, telegram_1.isTelegramBotConfigured)()) {
        res.status(503).send('Telegram bot not configured');
        return;
    }
    const update = req.body;
    const message = update.message;
    if (!message?.chat?.id || !message.text?.trim()) {
        res.status(200).send('OK');
        return;
    }
    try {
        await handleMessage(message);
        res.status(200).send('OK');
    }
    catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        v2_1.logger.error('telegramBotWebhook failed', { msg });
        res.status(500).send('Error');
    }
});
//# sourceMappingURL=telegramBotWebhook.js.map