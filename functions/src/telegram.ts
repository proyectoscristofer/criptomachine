import { logger } from 'firebase-functions/v2';
import { getTelegramSubscriberChatIds } from './telegramSubscribers';

export const TELEGRAM_SECRETS = ['TELEGRAM_BOT_TOKEN', 'TELEGRAM_CHAT_ID'] as const;

/** Comas, punto y coma o saltos de línea entre IDs. Ej: `123456,-987654321` */
export function parseTelegramChatIds(raw: string | undefined): string[] {
  if (!raw?.trim()) return [];
  const ids = raw
    .split(/[,;\s]+/)
    .map((id) => id.trim())
    .filter(Boolean);
  return [...new Set(ids)];
}

/** IDs en secret (admins bootstrap + siempre reciben alertas). */
export function getTelegramAdminChatIds(): string[] {
  return parseTelegramChatIds(process.env.TELEGRAM_CHAT_ID);
}

/** @deprecated Usar getAllTelegramNotificationChatIds(). */
export function getTelegramChatIds(): string[] {
  return getTelegramAdminChatIds();
}

export function isTelegramAdminChatId(chatId: string): boolean {
  const trimmed = chatId.trim();
  if (!trimmed) return false;
  return getTelegramAdminChatIds().includes(trimmed);
}

export async function getAllTelegramNotificationChatIds(): Promise<string[]> {
  const envIds = getTelegramAdminChatIds();
  const storedIds = await getTelegramSubscriberChatIds();
  return [...new Set([...envIds, ...storedIds])];
}

export async function isTelegramConfigured(): Promise<boolean> {
  if (!process.env.TELEGRAM_BOT_TOKEN?.trim()) return false;
  const ids = await getAllTelegramNotificationChatIds();
  return ids.length > 0;
}

export function isTelegramBotConfigured(): boolean {
  return Boolean(process.env.TELEGRAM_BOT_TOKEN?.trim());
}

/** Valida el header `x-telegram-trigger` contra un admin configurado. */
export function isTelegramTriggerAuthorized(key: string): boolean {
  return isTelegramAdminChatId(key);
}

async function sendTelegramHtmlToChat(
  token: string,
  chatId: string,
  text: string
): Promise<boolean> {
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
    logger.warn('sendTelegramHtml failed', {
      chatId,
      status: res.status,
      body: body.slice(0, 300),
    });
    return false;
  }
  return true;
}

export async function sendTelegramHtmlToSingleChat(chatId: string, text: string): Promise<boolean> {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token || !chatId.trim()) return false;
  return sendTelegramHtmlToChat(token, chatId.trim(), text);
}

export async function sendTelegramHtml(text: string): Promise<boolean> {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatIds = await getAllTelegramNotificationChatIds();
  if (!token || chatIds.length === 0) return false;

  const results = await Promise.all(
    chatIds.map((chatId) => sendTelegramHtmlToChat(token, chatId, text))
  );
  return results.some(Boolean);
}
