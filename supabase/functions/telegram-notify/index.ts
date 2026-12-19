/// <reference lib="deno.ns" />
// telegramNotify — envía una notificación a Telegram (depósitos/retiros).
// Equivalente a las notificaciones de telegramNotifications de Firebase.

import { withCors } from '../_shared/auth.ts';
import { query } from '../_shared/db.ts';

const TELEGRAM_API = 'https://api.telegram.org';

function getBotToken(): string {
  return Deno.env.get('TELEGRAM_BOT_TOKEN') ?? '';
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

interface TelegramSubscriber {
  chatId: string;
  [key: string]: unknown;
}

interface UserDoc {
  uid: string;
  nickname?: string;
  email?: string;
  [key: string]: unknown;
}

Deno.serve(
  withCors(async (req) => {
    if (req.method !== 'POST') {
      return new Response('Method not allowed', { status: 405 });
    }

    const authHeader = req.headers.get('authorization') ?? '';
    const cronSecret = Deno.env.get('CRON_SECRET') ?? '';
    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return new Response('Unauthorized', { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const event = String(body.event ?? '');
    const uid = String(body.uid ?? '');
    const amount = Number(body.amount ?? 0);

    try {
      // Obtener datos del usuario
      let userLabel = uid.slice(0, 8);
      if (uid) {
        const rows = await query<{ data: UserDoc }>('SELECT data FROM public.users WHERE id = $1', [uid]);
        if (rows.length > 0) {
          const u = rows[0].data;
          userLabel = u.nickname?.trim() || u.email?.trim() || uid.slice(0, 8);
        }
      }

      let message = '';
      if (event === 'deposit_credited') {
        message = `✅ <b>Depósito acreditado</b>\n👤 ${escapeHtml(userLabel)}\n💰 +${amount} MCM`;
      } else if (event === 'withdrawal_completed') {
        message = `💸 <b>Retiro completado</b>\n👤 ${escapeHtml(userLabel)}\n💰 ${amount} MCM`;
      } else if (event === 'withdrawal_failed') {
        message = `❌ <b>Retiro fallido</b>\n👤 ${escapeHtml(userLabel)}\n💰 ${amount} MCM`;
      } else if (event === 'new_user') {
        message = `🆕 <b>Nuevo usuario</b>\n👤 ${escapeHtml(userLabel)}`;
      } else {
        message = `🔔 <b>${escapeHtml(event)}</b>\n👤 ${escapeHtml(userLabel)}\n💰 ${amount} MCM`;
      }

      // Enviar a suscriptores
      const subs = await query<{ data: TelegramSubscriber }>('SELECT data FROM public.telegram_subscribers');
      for (const sub of subs) {
        await sendTelegramMessage(sub.data.chatId, message);
      }

      // También al chat admin si está configurado
      const adminChat = Deno.env.get('TELEGRAM_CHAT_ID') ?? '';
      if (adminChat) {
        await sendTelegramMessage(adminChat, message);
      }

      return new Response(JSON.stringify({ success: true, sent: subs.length + (adminChat ? 1 : 0) }), {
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
