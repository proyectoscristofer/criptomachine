/// <reference lib="deno.ns" />
// telegramBalanceReportNow — envía el reporte de balance a Telegram.
// Equivalente a la Cloud Function telegramBalanceReportNow de Firebase.

import { withCors } from '../_shared/auth.ts';
import { query } from '../_shared/db.ts';

const TELEGRAM_API = 'https://api.telegram.org';

function getBotToken(): string {
  return Deno.env.get('TELEGRAM_BOT_TOKEN') ?? '';
}
function getChatId(): string {
  return Deno.env.get('TELEGRAM_CHAT_ID') ?? '';
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

async function sendTelegramMessage(chatId: string, text: string): Promise<void> {
  const token = getBotToken();
  if (!token) return;
  const url = `${TELEGRAM_API}/bot${token}/sendMessage`;
  await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'HTML' }),
  });
}

interface UserDoc {
  uid: string;
  balance: number;
  [key: string]: unknown;
}

interface WithdrawalDoc {
  uid: string;
  amountMcm: number;
  status: string;
  [key: string]: unknown;
}

Deno.serve(
  withCors(async (req) => {
    if (req.method !== 'POST' && req.method !== 'GET') {
      return new Response('Method not allowed', { status: 405 });
    }

    const authHeader = req.headers.get('authorization') ?? '';
    const cronSecret = Deno.env.get('CRON_SECRET') ?? '';
    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return new Response('Unauthorized', { status: 401 });
    }

    try {
      const [userRows, withdrawalRows] = await Promise.all([
        query<{ data: UserDoc }>('SELECT data FROM public.users'),
        query<{ data: WithdrawalDoc }>('SELECT data FROM public.withdrawals'),
      ]);

      const totalUsers = userRows.length;
      const totalBalance = userRows.reduce((s, u) => s + Number(u.data.balance ?? 0), 0);
      const pendingWithdrawals = withdrawalRows
        .map((r) => r.data)
        .filter((w) => ['pending', 'processing'].includes(w.status));
      const pendingUsd = pendingWithdrawals.reduce((s, w) => s + Number(w.amountMcm ?? 0), 0);

      const lines = [
        '📊 <b>Reporte MCM</b>',
        '',
        `👥 Usuarios: <b>${totalUsers}</b>`,
        `💰 Balance total: <b>${Math.round(totalBalance * 100) / 100} MCM</b>`,
        `⏳ Retiros pendientes: <b>${pendingWithdrawals.length}</b> (${Math.round(pendingUsd * 100) / 100} MCM)`,
        '',
        `🕐 ${new Date().toISOString()}`,
      ];

      const chatId = getChatId();
      if (chatId) {
        await sendTelegramMessage(chatId, lines.join('\n'));
      }

      return new Response(JSON.stringify({ success: true }), {
        status: 200, headers: { 'Content-Type': 'application/json' },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Internal error';
      return new Response(JSON.stringify({ error: msg }), {
        status: 500, headers: { 'Content-Type': 'application/json' },
      });
    }
  })
);
