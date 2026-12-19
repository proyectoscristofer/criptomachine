/// <reference lib="deno.ns" />
// telegramBotWebhook — recibe actualizaciones del bot de Telegram.
// Equivalente a la Cloud Function telegramBotWebhook de Firebase.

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

function isStartCommand(text: string | undefined): boolean {
  if (!text) return false;
  return /^\/start(?:@\w+)?(?:\s|$)/i.test(text.trim());
}

function isStopCommand(text: string | undefined): boolean {
  if (!text) return false;
  return /^\/(?:stop|baja|unsubscribe)(?:@\w+)?(?:\s|$)/i.test(text.trim());
}

async function sendTelegramMessage(chatId: string, text: string): Promise<void> {
  const token = getBotToken();
  if (!token) return;
  const url = `${TELEGRAM_API}/bot${token}/sendMessage`;
  await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      parse_mode: 'HTML',
    }),
  });
}

async function addSubscriber(chatId: string): Promise<void> {
  await query(
    `INSERT INTO public.telegram_subscribers (id, data) VALUES ($1, $2::jsonb)
     ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
    [chatId, JSON.stringify({ chatId, subscribedAt: Date.now() })]
  );
}

async function removeSubscriber(chatId: string): Promise<void> {
  await query('DELETE FROM public.telegram_subscribers WHERE id = $1', [chatId]);
}

Deno.serve(
  withCors(async (req) => {
    if (req.method !== 'POST') {
      return new Response('Method not allowed', { status: 405 });
    }

    const update = await req.json().catch(() => ({}));
    const message = update.message ?? {};
    const chat = message.chat ?? {};
    const from = message.from ?? {};
    const text = String(message.text ?? '');
    const chatId = chat.id != null ? String(chat.id) : '';

    if (!chatId) {
      return new Response('ok', { status: 200 });
    }

    try {
      if (isStartCommand(text)) {
        const name = from.first_name?.trim() || from.username?.trim() || 'there';
        const isGroup = chat.type === 'group' || chat.type === 'supergroup';
        const lines = [
          '👋 <b>¡Bienvenido a Meta Crypto Machine!</b>',
          '',
          `Hola, ${escapeHtml(name)}.`,
          '',
          isGroup
            ? 'Este bot puede enviar alertas administrativas a este grupo cuando su ID esté configurado.'
            : 'Has activado el bot de notificaciones administrativas de MCM.',
          '',
          '<b>Tu Chat ID</b>:',
          `<code>${escapeHtml(chatId)}</code>`,
          '',
          'Comparte este ID con el administrador para recibir alertas.',
          '',
          'Para dejar de recibir alertas: <code>/stop</code>',
        ];
        await addSubscriber(chatId);
        await sendTelegramMessage(chatId, lines.join('\n'));
      } else if (isStopCommand(text)) {
        await removeSubscriber(chatId);
        await sendTelegramMessage(chatId, 'Has dejado de recibir alertas. Para reactivarlas: <code>/start</code>');
      }

      return new Response('ok', { status: 200 });
    } catch (err) {
      console.error('Telegram webhook error:', err);
      return new Response('ok', { status: 200 });
    }
  })
);
