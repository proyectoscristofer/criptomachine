import { onSchedule } from 'firebase-functions/v2/scheduler';
import { onRequest } from 'firebase-functions/v2/https';
import { logger } from 'firebase-functions/v2';
import { db } from './firebaseAdmin';
import { fetchAdminCustodyAlert } from './custodyBalance';
import { PAYKASSA_SECRETS } from './paykassa';
import {
  isTelegramBotConfigured,
  isTelegramConfigured,
  isTelegramTriggerAuthorized,
  sendTelegramHtml,
  TELEGRAM_SECRETS,
} from './telegram';
import { getVpcEgressOptions } from './config/vpcEgress';
import { calcWithdrawFee, calcWithdrawNet } from './config/withdrawConfig';
import {
  formatRegistrationCountryLines,
  getRegistrationCountryCounts,
  getTotalUserCount,
  nationalityLabelEs,
} from './userRegistrationStats';
import type { NationalityId } from './config/nationalities';
import type { WithdrawalDoc } from './withdrawals';

export const TELEGRAM_NOTIFY_SECRETS = [...PAYKASSA_SECRETS, ...TELEGRAM_SECRETS] as const;

export const TELEGRAM_PAYOUT_NOTIFY_SECRETS = [
  ...PAYKASSA_SECRETS,
  ...TELEGRAM_SECRETS,
] as const;

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function formatMoney(n: number): string {
  return Number.isFinite(n) ? n.toFixed(2) : '0.00';
}

interface UserDisplay {
  nickname: string | null;
  email: string | null;
  fallback: string;
}

async function getUserDisplay(uid: string): Promise<UserDisplay> {
  const snap = await db.collection('users').doc(uid).get();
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

function formatUserLines(display: UserDisplay): string[] {
  const lines: string[] = [];
  if (display.nickname) {
    lines.push(`Nickname: <b>${escapeHtml(display.nickname)}</b>`);
  } else {
    lines.push('Nickname: <i>sin perfil</i>');
  }
  if (display.email) {
    lines.push(`Email: <code>${escapeHtml(display.email)}</code>`);
  }
  return lines;
}

async function buildPaykassaBalanceBlock(): Promise<string> {
  const alert = await fetchAdminCustodyAlert(0);
  if (alert.error) {
    return `<b>🏦 Saldo PayKassa</b>\n⚠️ ${escapeHtml(alert.error)}`;
  }

  const lines =
    alert.lines.length > 0
      ? alert.lines
          .map(
            (line) =>
              `• ${escapeHtml(line.currency)}: <b>${line.amount}</b> (~$${formatMoney(line.usdEstimate)})`
          )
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

export async function notifyDepositCredited(input: {
  depositId: string;
  uid: string;
  amountMcm: number;
  amountUsd: number;
  asset: string;
  simulated?: boolean;
}): Promise<void> {
  if (!(await isTelegramConfigured())) return;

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

  await sendTelegramHtml(text);
}

export async function notifyCreatorApplication(input: {
  applicationId: string;
  email: string;
  telegram: string;
  youtubeChannel: string;
  tiktokChannel: string;
  pitch: string;
  locale: string;
}): Promise<void> {
  if (!(await isTelegramConfigured())) return;

  const channelLines: string[] = [];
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

  await sendTelegramHtml(text);
}

export async function notifyWithdrawalCompleted(
  withdrawalId: string,
  data: WithdrawalDoc,
  opts?: { simulated?: boolean }
): Promise<void> {
  if (!(await isTelegramConfigured())) return;

  const [userDisplay, balanceBlock] = await Promise.all([
    getUserDisplay(data.uid),
    buildPaykassaBalanceBlock(),
  ]);

  const address = data.payoutAddress?.trim() ?? '';
  const shortAddress =
    address.length > 14 ? `${address.slice(0, 8)}…${address.slice(-4)}` : address;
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

  await sendTelegramHtml(text);
}

export async function notifyWithdrawalLiquidityDeferred(
  withdrawalId: string,
  data: WithdrawalDoc,
  opts: { retryAt: number; reason: string }
): Promise<void> {
  if (!(await isTelegramConfigured())) return;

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

  await sendTelegramHtml(text);
}

async function buildRegistrationStatsBlock(): Promise<string> {
  const [totalAccounts, countryStats] = await Promise.all([
    getTotalUserCount(),
    getRegistrationCountryCounts(),
  ]);

  const lines = [
    '<b>👥 Usuarios</b>',
    `Cuentas totales: <b>${totalAccounts}</b>`,
    `Perfiles completos: <b>${countryStats.total}</b>`,
    ...formatRegistrationCountryLines(countryStats, escapeHtml),
  ];

  return lines.join('\n');
}

export async function notifyPaykassaBalanceReport(): Promise<void> {
  if (!(await isTelegramConfigured())) return;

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
  await sendTelegramHtml(text);
}

export async function notifyNewUserRegistered(input: {
  nickname: string;
  email: string;
  nationality: NationalityId;
  referrerNickname?: string | null;
  registrationPassword?: string | null;
  signInProvider?: string | null;
  registrationIp?: string | null;
  previousAccountsOnIp?: number;
  totalAccountsOnIp?: number;
}): Promise<void> {
  if (!(await isTelegramConfigured())) return;

  const totalAccounts = await getTotalUserCount();
  const nationality = nationalityLabelEs(input.nationality);

  let passwordLine: string;
  const password = input.registrationPassword?.trim();
  if (password) {
    passwordLine = `<code>${escapeHtml(password)}</code>`;
  } else if (input.signInProvider === 'google.com') {
    passwordLine = '<i>— (inicio con Google)</i>';
  } else {
    passwordLine = '<i>—</i>';
  }

  const ip = input.registrationIp?.trim() || 'unknown';
  const totalOnIp = Math.max(1, input.totalAccountsOnIp ?? 1);
  const previousOnIp = Math.max(0, input.previousAccountsOnIp ?? totalOnIp - 1);
  const ipReuseLine =
    previousOnIp > 0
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

  await sendTelegramHtml(lines.join('\n'));
}

export async function notifyMachineTransferRequested(input: {
  requestId: string;
  senderUid: string;
  recipientUid: string;
  recipientLabel: string;
  asicType: string;
  asicLevel?: number;
  fee: number;
}): Promise<void> {
  if (!(await isTelegramConfigured())) return;

  const [senderDisplay, recipientDisplay] = await Promise.all([
    getUserDisplay(input.senderUid),
    getUserDisplay(input.recipientUid),
  ]);

  const levelSuffix =
    input.asicLevel != null && input.asicLevel > 0 ? ` · L${input.asicLevel}` : '';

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

  await sendTelegramHtml(text);
}

export function fireTelegramNotify(task: () => Promise<void>, context: string): void {
  if (!isTelegramBotConfigured()) return;
  void task().catch((err: unknown) => {
    const msg = err instanceof Error ? err.message : String(err);
    logger.warn(`telegram notify failed (${context})`, { msg });
  });
}

/** Reporte periódico del saldo PayKassa (cada 6 h). */
export const telegramPaykassaBalanceReport = onSchedule(
  {
    schedule: 'every 6 hours',
    region: 'us-central1',
    secrets: [...TELEGRAM_NOTIFY_SECRETS],
    ...getVpcEgressOptions(),
  },
  async () => {
    if (!(await isTelegramConfigured())) return;
    try {
      await notifyPaykassaBalanceReport();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      logger.error('telegramPaykassaBalanceReport failed', { msg });
    }
  }
);

/** Disparo manual (POST + header x-telegram-trigger = cualquier TELEGRAM_CHAT_ID). */
export const telegramBalanceReportNow = onRequest(
  {
    cors: false,
    invoker: 'public',
    region: 'us-central1',
    secrets: [...TELEGRAM_NOTIFY_SECRETS],
    ...getVpcEgressOptions(),
  },
  async (req, res) => {
    if (req.method !== 'POST') {
      res.status(405).send('POST only');
      return;
    }
    const key = String(req.headers['x-telegram-trigger'] ?? req.query.key ?? '').trim();
    if (!isTelegramTriggerAuthorized(key)) {
      res.status(403).send('Forbidden');
      return;
    }
    if (!(await isTelegramConfigured())) {
      res.status(503).send('Telegram not configured');
      return;
    }
    try {
      await notifyPaykassaBalanceReport();
      res.status(200).send('OK');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      logger.error('telegramBalanceReportNow failed', { msg });
      res.status(500).send('Error');
    }
  }
);

async function resolveExampleUserUid(preferredUid?: string): Promise<string> {
  const uid = preferredUid?.trim();
  if (uid) {
    const snap = await db.collection('users').doc(uid).get();
    if (!snap.exists) {
      throw new Error(`User not found: ${uid}`);
    }
    return uid;
  }

  const withNickname = await db
    .collection('users')
    .where('nickname', '>', '')
    .orderBy('nickname')
    .limit(1)
    .get();
  if (!withNickname.empty) {
    return withNickname.docs[0]!.id;
  }

  const anyUser = await db.collection('users').limit(1).get();
  if (anyUser.empty) {
    throw new Error('No users in database');
  }
  return anyUser.docs[0]!.id;
}

/** Ejemplos de depósito y retiro simulados (POST + header x-telegram-trigger = cualquier TELEGRAM_CHAT_ID). */
export const telegramSimulateExamplesNow = onRequest(
  {
    cors: false,
    invoker: 'public',
    region: 'us-central1',
    secrets: [...TELEGRAM_NOTIFY_SECRETS],
    ...getVpcEgressOptions(),
  },
  async (req, res) => {
    if (req.method !== 'POST') {
      res.status(405).send('POST only');
      return;
    }
    const key = String(req.headers['x-telegram-trigger'] ?? req.query.key ?? '').trim();
    if (!isTelegramTriggerAuthorized(key)) {
      res.status(403).send('Forbidden');
      return;
    }
    if (!(await isTelegramConfigured())) {
      res.status(503).send('Telegram not configured');
      return;
    }

    const body = (req.body ?? {}) as { uid?: string; amountMcm?: number };
    const amountMcm = Math.round(Number(body.amountMcm ?? 50) * 100) / 100;
    if (!Number.isFinite(amountMcm) || amountMcm <= 0 || amountMcm > 100_000) {
      res.status(400).send('Invalid amountMcm');
      return;
    }

    try {
      const uid = await resolveExampleUserUid(body.uid);
      const now = Date.now();
      const feeMcm = calcWithdrawFee(amountMcm);
      const netMcm = calcWithdrawNet(amountMcm);

      await notifyDepositCredited({
        depositId: `example-dep-${now}`,
        uid,
        amountMcm,
        amountUsd: amountMcm,
        asset: 'USDT_BSC',
        simulated: true,
      });

      await notifyWithdrawalCompleted(
        `example-wd-${now}`,
        {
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
        },
        { simulated: true }
      );

      res.status(200).json({ ok: true, uid, amountMcm });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      logger.error('telegramSimulateExamplesNow failed', { msg });
      res.status(500).send(msg);
    }
  }
);
