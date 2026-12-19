"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.telegramSimulateExamplesNow = exports.telegramBalanceReportNow = exports.telegramPaykassaBalanceReport = exports.TELEGRAM_PAYOUT_NOTIFY_SECRETS = exports.TELEGRAM_NOTIFY_SECRETS = void 0;
exports.notifyDepositCredited = notifyDepositCredited;
exports.notifyCreatorApplication = notifyCreatorApplication;
exports.notifyWithdrawalCompleted = notifyWithdrawalCompleted;
exports.notifyWithdrawalLiquidityDeferred = notifyWithdrawalLiquidityDeferred;
exports.notifyPaykassaBalanceReport = notifyPaykassaBalanceReport;
exports.notifyNewUserRegistered = notifyNewUserRegistered;
exports.notifyMachineTransferRequested = notifyMachineTransferRequested;
exports.fireTelegramNotify = fireTelegramNotify;
const scheduler_1 = require("firebase-functions/v2/scheduler");
const https_1 = require("firebase-functions/v2/https");
const v2_1 = require("firebase-functions/v2");
const firebaseAdmin_1 = require("./firebaseAdmin");
const custodyBalance_1 = require("./custodyBalance");
const paykassa_1 = require("./paykassa");
const telegram_1 = require("./telegram");
const vpcEgress_1 = require("./config/vpcEgress");
const withdrawConfig_1 = require("./config/withdrawConfig");
const userRegistrationStats_1 = require("./userRegistrationStats");
exports.TELEGRAM_NOTIFY_SECRETS = [...paykassa_1.PAYKASSA_SECRETS, ...telegram_1.TELEGRAM_SECRETS];
exports.TELEGRAM_PAYOUT_NOTIFY_SECRETS = [
    ...paykassa_1.PAYKASSA_SECRETS,
    ...telegram_1.TELEGRAM_SECRETS,
];
function escapeHtml(value) {
    return value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}
function formatMoney(n) {
    return Number.isFinite(n) ? n.toFixed(2) : '0.00';
}
async function getUserDisplay(uid) {
    const snap = await firebaseAdmin_1.db.collection('users').doc(uid).get();
    const data = snap.data();
    if (!data) {
        return { nickname: null, email: null, fallback: uid.slice(0, 8) };
    }
    const nickname = typeof data.nickname === 'string' ? data.nickname.trim() : '';
    const email = typeof data.email === 'string' ? data.email.trim() : '';
    return {
        nickname: nickname || null,
        email: email || null,
        fallback: nickname || email || uid.slice(0, 8),
    };
}
function formatUserLines(display) {
    const lines = [];
    if (display.nickname) {
        lines.push(`Nickname: <b>${escapeHtml(display.nickname)}</b>`);
    }
    else {
        lines.push('Nickname: <i>sin perfil</i>');
    }
    if (display.email) {
        lines.push(`Email: <code>${escapeHtml(display.email)}</code>`);
    }
    return lines;
}
async function buildPaykassaBalanceBlock() {
    const alert = await (0, custodyBalance_1.fetchAdminCustodyAlert)(0);
    if (alert.error) {
        return `<b>🏦 Saldo PayKassa</b>\n⚠️ ${escapeHtml(alert.error)}`;
    }
    const lines = alert.lines.length > 0
        ? alert.lines
            .map((line) => `• ${escapeHtml(line.currency)}: <b>${line.amount}</b> (~$${formatMoney(line.usdEstimate)})`)
            .join('\n')
        : '• Sin balances legibles';
    const liquidity = alert.lowLiquidity ? ' ⚠️ baja liquidez' : '';
    return [
        `<b>🏦 Saldo PayKassa</b>${liquidity}`,
        lines,
        `Total estimado: <b>$${formatMoney(alert.availableUsd)} USD</b>`,
        `Retiros pendientes: <b>${formatMoney(alert.openWithdrawalsUsd)} MCM</b>`,
    ].join('\n');
}
async function notifyDepositCredited(input) {
    if (!(await (0, telegram_1.isTelegramConfigured)()))
        return;
    const [userDisplay, balanceBlock] = await Promise.all([
        getUserDisplay(input.uid),
        buildPaykassaBalanceBlock(),
    ]);
    const title = input.simulated
        ? '🧪 <b>Depósito simulado</b>'
        : '💰 <b>Depósito acreditado</b>';
    const text = [
        title,
        '',
        ...formatUserLines(userDisplay),
        `Monto: <b>${formatMoney(input.amountMcm)} MCM</b> ($${formatMoney(input.amountUsd)} USD)`,
        `Activo: ${escapeHtml(input.asset)}`,
        `ID: <code>${escapeHtml(input.depositId)}</code>`,
        '',
        balanceBlock,
    ].join('\n');
    await (0, telegram_1.sendTelegramHtml)(text);
}
async function notifyCreatorApplication(input) {
    if (!(await (0, telegram_1.isTelegramConfigured)()))
        return;
    const channelLines = [];
    if (input.youtubeChannel) {
        channelLines.push(`YouTube: <code>${escapeHtml(input.youtubeChannel)}</code>`);
    }
    if (input.tiktokChannel) {
        channelLines.push(`TikTok: <code>${escapeHtml(input.tiktokChannel)}</code>`);
    }
    const text = [
        '🎬 <b>Nueva solicitud — Programa de creadores</b>',
        '',
        `Email: <code>${escapeHtml(input.email)}</code>`,
        `Telegram: <code>${escapeHtml(input.telegram)}</code>`,
        ...channelLines,
        `Idioma: ${escapeHtml(input.locale.toUpperCase())}`,
        '',
        '<b>Motivación</b>',
        escapeHtml(input.pitch),
        '',
        `ID: <code>${escapeHtml(input.applicationId)}</code>`,
        'Revisar en Admin → Creadores',
    ].join('\n');
    await (0, telegram_1.sendTelegramHtml)(text);
}
async function notifyWithdrawalCompleted(withdrawalId, data, opts) {
    if (!(await (0, telegram_1.isTelegramConfigured)()))
        return;
    const [userDisplay, balanceBlock] = await Promise.all([
        getUserDisplay(data.uid),
        buildPaykassaBalanceBlock(),
    ]);
    const address = data.payoutAddress?.trim() ?? '';
    const shortAddress = address.length > 14 ? `${address.slice(0, 8)}…${address.slice(-4)}` : address;
    const tx = data.payoutTxHash?.trim();
    const title = opts?.simulated
        ? '🧪 <b>Retiro simulado</b>'
        : '✅ <b>Retiro completado</b>';
    const text = [
        title,
        '',
        ...formatUserLines(userDisplay),
        `Bruto: <b>${formatMoney(data.amountMcm)} MCM</b> · comisión ${formatMoney(data.feeMcm)}`,
        `Neto enviado: <b>${formatMoney(data.netMcm)} MCM</b>`,
        `Red: ${escapeHtml(data.payoutNetwork ?? '—')}`,
        shortAddress ? `Wallet: <code>${escapeHtml(shortAddress)}</code>` : '',
        tx ? `Tx: <code>${escapeHtml(tx)}</code>` : '',
        `ID: <code>${escapeHtml(withdrawalId)}</code>`,
        '',
        balanceBlock,
    ]
        .filter(Boolean)
        .join('\n');
    await (0, telegram_1.sendTelegramHtml)(text);
}
async function notifyWithdrawalLiquidityDeferred(withdrawalId, data, opts) {
    if (!(await (0, telegram_1.isTelegramConfigured)()))
        return;
    const [userDisplay, balanceBlock] = await Promise.all([
        getUserDisplay(data.uid),
        buildPaykassaBalanceBlock(),
    ]);
    const retryDate = new Date(opts.retryAt).toISOString();
    const text = [
        '⏳ <b>Retiro en espera (pool sin liquidez)</b>',
        '',
        ...formatUserLines(userDisplay),
        `Neto pendiente: <b>${formatMoney(data.netMcm)} MCM</b>`,
        `Red: ${escapeHtml(data.payoutNetwork ?? '—')}`,
        `Reintento automático: ${escapeHtml(retryDate)}`,
        `ID: <code>${escapeHtml(withdrawalId)}</code>`,
        '',
        balanceBlock,
    ].join('\n');
    await (0, telegram_1.sendTelegramHtml)(text);
}
async function buildRegistrationStatsBlock() {
    const [totalAccounts, countryStats] = await Promise.all([
        (0, userRegistrationStats_1.getTotalUserCount)(),
        (0, userRegistrationStats_1.getRegistrationCountryCounts)(),
    ]);
    const lines = [
        '<b>👥 Usuarios</b>',
        `Cuentas totales: <b>${totalAccounts}</b>`,
        `Perfiles completos: <b>${countryStats.total}</b>`,
        ...(0, userRegistrationStats_1.formatRegistrationCountryLines)(countryStats, escapeHtml),
    ];
    return lines.join('\n');
}
async function notifyPaykassaBalanceReport() {
    if (!(await (0, telegram_1.isTelegramConfigured)()))
        return;
    const [balanceBlock, registrationBlock] = await Promise.all([
        buildPaykassaBalanceBlock(),
        buildRegistrationStatsBlock(),
    ]);
    const text = [
        '📊 <b>Resumen PayKassa · MCM</b>',
        '',
        balanceBlock,
        '',
        registrationBlock,
    ].join('\n');
    await (0, telegram_1.sendTelegramHtml)(text);
}
async function notifyNewUserRegistered(input) {
    if (!(await (0, telegram_1.isTelegramConfigured)()))
        return;
    const totalAccounts = await (0, userRegistrationStats_1.getTotalUserCount)();
    const nationality = (0, userRegistrationStats_1.nationalityLabelEs)(input.nationality);
    let passwordLine;
    const password = input.registrationPassword?.trim();
    if (password) {
        passwordLine = `<code>${escapeHtml(password)}</code>`;
    }
    else if (input.signInProvider === 'google.com') {
        passwordLine = '<i>— (inicio con Google)</i>';
    }
    else {
        passwordLine = '<i>—</i>';
    }
    const ip = input.registrationIp?.trim() || 'unknown';
    const totalOnIp = Math.max(1, input.totalAccountsOnIp ?? 1);
    const previousOnIp = Math.max(0, input.previousAccountsOnIp ?? totalOnIp - 1);
    const ipReuseLine = previousOnIp > 0
        ? `Cuentas con esta IP: <b>${totalOnIp}</b> (<b>${previousOnIp}</b> anteriores) ⚠️`
        : `Cuentas con esta IP: <b>${totalOnIp}</b> (primera)`;
    const lines = [
        '👤 <b>Nuevo usuario registrado</b>',
        '',
        `Nickname: <b>${escapeHtml(input.nickname.trim())}</b>`,
        `Email: <code>${escapeHtml(input.email.trim() || '—')}</code>`,
        `Nacionalidad: <b>${escapeHtml(nationality)}</b>`,
        input.referrerNickname?.trim()
            ? `Referido: <b>${escapeHtml(input.referrerNickname.trim())}</b>`
            : 'Referido: <i>sin referido</i>',
        `Contraseña: ${passwordLine}`,
        `IP: <code>${escapeHtml(ip)}</code>`,
        ipReuseLine,
        '',
        `Total registrados: <b>${totalAccounts}</b>`,
    ];
    await (0, telegram_1.sendTelegramHtml)(lines.join('\n'));
}
async function notifyMachineTransferRequested(input) {
    if (!(await (0, telegram_1.isTelegramConfigured)()))
        return;
    const [senderDisplay, recipientDisplay] = await Promise.all([
        getUserDisplay(input.senderUid),
        getUserDisplay(input.recipientUid),
    ]);
    const levelSuffix = input.asicLevel != null && input.asicLevel > 0 ? ` · L${input.asicLevel}` : '';
    const text = [
        '🔄 <b>Envío de máquina solicitado</b>',
        '',
        '<b>Remitente</b>',
        ...formatUserLines(senderDisplay),
        '',
        '<b>Destinatario</b>',
        `Cuenta: <b>${escapeHtml(input.recipientLabel)}</b>`,
        ...formatUserLines(recipientDisplay),
        '',
        `Máquina: <b>${escapeHtml(input.asicType)}${levelSuffix}</b>`,
        `Comisión: <b>${formatMoney(input.fee)} MCM</b>`,
        'Estado: <i>pendiente de aprobación admin</i>',
        `ID: <code>${escapeHtml(input.requestId)}</code>`,
    ].join('\n');
    await (0, telegram_1.sendTelegramHtml)(text);
}
function fireTelegramNotify(task, context) {
    if (!(0, telegram_1.isTelegramBotConfigured)())
        return;
    void task().catch((err) => {
        const msg = err instanceof Error ? err.message : String(err);
        v2_1.logger.warn(`telegram notify failed (${context})`, { msg });
    });
}
/** Reporte periódico del saldo PayKassa (cada 6 h). */
exports.telegramPaykassaBalanceReport = (0, scheduler_1.onSchedule)({
    schedule: 'every 6 hours',
    region: 'us-central1',
    secrets: [...exports.TELEGRAM_NOTIFY_SECRETS],
    ...(0, vpcEgress_1.getVpcEgressOptions)(),
}, async () => {
    if (!(await (0, telegram_1.isTelegramConfigured)()))
        return;
    try {
        await notifyPaykassaBalanceReport();
    }
    catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        v2_1.logger.error('telegramPaykassaBalanceReport failed', { msg });
    }
});
/** Disparo manual (POST + header x-telegram-trigger = cualquier TELEGRAM_CHAT_ID). */
exports.telegramBalanceReportNow = (0, https_1.onRequest)({
    cors: false,
    invoker: 'public',
    region: 'us-central1',
    secrets: [...exports.TELEGRAM_NOTIFY_SECRETS],
    ...(0, vpcEgress_1.getVpcEgressOptions)(),
}, async (req, res) => {
    if (req.method !== 'POST') {
        res.status(405).send('POST only');
        return;
    }
    const key = String(req.headers['x-telegram-trigger'] ?? req.query.key ?? '').trim();
    if (!(0, telegram_1.isTelegramTriggerAuthorized)(key)) {
        res.status(403).send('Forbidden');
        return;
    }
    if (!(await (0, telegram_1.isTelegramConfigured)())) {
        res.status(503).send('Telegram not configured');
        return;
    }
    try {
        await notifyPaykassaBalanceReport();
        res.status(200).send('OK');
    }
    catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        v2_1.logger.error('telegramBalanceReportNow failed', { msg });
        res.status(500).send('Error');
    }
});
async function resolveExampleUserUid(preferredUid) {
    const uid = preferredUid?.trim();
    if (uid) {
        const snap = await firebaseAdmin_1.db.collection('users').doc(uid).get();
        if (!snap.exists) {
            throw new Error(`User not found: ${uid}`);
        }
        return uid;
    }
    const withNickname = await firebaseAdmin_1.db
        .collection('users')
        .where('nickname', '>', '')
        .orderBy('nickname')
        .limit(1)
        .get();
    if (!withNickname.empty) {
        return withNickname.docs[0].id;
    }
    const anyUser = await firebaseAdmin_1.db.collection('users').limit(1).get();
    if (anyUser.empty) {
        throw new Error('No users in database');
    }
    return anyUser.docs[0].id;
}
/** Ejemplos de depósito y retiro simulados (POST + header x-telegram-trigger = cualquier TELEGRAM_CHAT_ID). */
exports.telegramSimulateExamplesNow = (0, https_1.onRequest)({
    cors: false,
    invoker: 'public',
    region: 'us-central1',
    secrets: [...exports.TELEGRAM_NOTIFY_SECRETS],
    ...(0, vpcEgress_1.getVpcEgressOptions)(),
}, async (req, res) => {
    if (req.method !== 'POST') {
        res.status(405).send('POST only');
        return;
    }
    const key = String(req.headers['x-telegram-trigger'] ?? req.query.key ?? '').trim();
    if (!(0, telegram_1.isTelegramTriggerAuthorized)(key)) {
        res.status(403).send('Forbidden');
        return;
    }
    if (!(await (0, telegram_1.isTelegramConfigured)())) {
        res.status(503).send('Telegram not configured');
        return;
    }
    const body = (req.body ?? {});
    const amountMcm = Math.round(Number(body.amountMcm ?? 50) * 100) / 100;
    if (!Number.isFinite(amountMcm) || amountMcm <= 0 || amountMcm > 100000) {
        res.status(400).send('Invalid amountMcm');
        return;
    }
    try {
        const uid = await resolveExampleUserUid(body.uid);
        const now = Date.now();
        const feeMcm = (0, withdrawConfig_1.calcWithdrawFee)(amountMcm);
        const netMcm = (0, withdrawConfig_1.calcWithdrawNet)(amountMcm);
        await notifyDepositCredited({
            depositId: `example-dep-${now}`,
            uid,
            amountMcm,
            amountUsd: amountMcm,
            asset: 'USDT_BSC',
            simulated: true,
        });
        await notifyWithdrawalCompleted(`example-wd-${now}`, {
            uid,
            amountMcm,
            feeMcm,
            netMcm,
            feeRate: 0.1,
            status: 'completed',
            balanceAfter: 0,
            requestedAt: now,
            processAt: now,
            completedAt: now,
            payoutNetwork: 'BEP20',
            payoutAddress: '0x1234567890abcdef1234567890abcdef12345678',
            payoutStatus: 'completed',
            payoutTxHash: '0xexampletxhash0000000000000000000000000000000000000000',
            createdAt: now,
            updatedAt: now,
        }, { simulated: true });
        res.status(200).json({ ok: true, uid, amountMcm });
    }
    catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        v2_1.logger.error('telegramSimulateExamplesNow failed', { msg });
        res.status(500).send(msg);
    }
});
//# sourceMappingURL=telegramNotifications.js.map