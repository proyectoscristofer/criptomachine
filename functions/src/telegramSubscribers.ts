import { logger } from 'firebase-functions/v2';
import { db } from './firebaseAdmin';

const TELEGRAM_CONFIG_DOC = 'config/telegram';
const CACHE_TTL_MS = 30_000;

interface TelegramConfigDoc {
  subscriberChatIds?: string[];
  updatedAt?: number;
  updatedByChatId?: string;
}

let cachedSubscriberIds: string[] = [];
let cacheExpiresAt = 0;

function invalidateSubscriberCache(): void {
  cacheExpiresAt = 0;
  cachedSubscriberIds = [];
}

export function isValidTelegramChatId(value: string): boolean {
  return /^-?\d{5,20}$/.test(value.trim());
}

export async function getTelegramSubscriberChatIds(): Promise<string[]> {
  const now = Date.now();
  if (now < cacheExpiresAt) {
    return [...cachedSubscriberIds];
  }

  try {
    const snap = await db.doc(TELEGRAM_CONFIG_DOC).get();
    const data = snap.data() as TelegramConfigDoc | undefined;
    const ids = Array.isArray(data?.subscriberChatIds)
      ? data!.subscriberChatIds.filter((id) => typeof id === 'string' && isValidTelegramChatId(id))
      : [];
    cachedSubscriberIds = [...new Set(ids)];
    cacheExpiresAt = now + CACHE_TTL_MS;
    return [...cachedSubscriberIds];
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    logger.warn('getTelegramSubscriberChatIds failed', { msg });
    return [...cachedSubscriberIds];
  }
}

export async function addTelegramSubscriber(
  chatId: string,
  addedByChatId: string
): Promise<{ ok: true; chatIds: string[] } | { ok: false; error: string }> {
  const normalized = chatId.trim();
  if (!isValidTelegramChatId(normalized)) {
    return { ok: false, error: 'ID inválido' };
  }

  const ref = db.doc(TELEGRAM_CONFIG_DOC);
  const now = Date.now();

  const result = await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const data = snap.data() as TelegramConfigDoc | undefined;
    const current = Array.isArray(data?.subscriberChatIds)
      ? data!.subscriberChatIds.filter((id) => typeof id === 'string' && isValidTelegramChatId(id))
      : [];

    if (current.includes(normalized)) {
      return { chatIds: current, alreadyExists: true };
    }

    const chatIds = [...current, normalized];
    tx.set(
      ref,
      {
        subscriberChatIds: chatIds,
        updatedAt: now,
        updatedByChatId: addedByChatId,
      },
      { merge: true }
    );
    return { chatIds, alreadyExists: false };
  });

  invalidateSubscriberCache();
  if (result.alreadyExists) {
    return { ok: false, error: 'already_exists' };
  }
  return { ok: true, chatIds: result.chatIds };
}

export async function removeTelegramSubscriber(
  chatId: string
): Promise<{ ok: true; chatIds: string[] } | { ok: false; error: string }> {
  const normalized = chatId.trim();
  if (!isValidTelegramChatId(normalized)) {
    return { ok: false, error: 'ID inválido' };
  }

  const ref = db.doc(TELEGRAM_CONFIG_DOC);
  const now = Date.now();

  const result = await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const data = snap.data() as TelegramConfigDoc | undefined;
    const current = Array.isArray(data?.subscriberChatIds)
      ? data!.subscriberChatIds.filter((id) => typeof id === 'string' && isValidTelegramChatId(id))
      : [];

    if (!current.includes(normalized)) {
      return { chatIds: current, removed: false };
    }

    const chatIds = current.filter((id) => id !== normalized);
    tx.set(
      ref,
      {
        subscriberChatIds: chatIds,
        updatedAt: now,
      },
      { merge: true }
    );
    return { chatIds, removed: true };
  });

  invalidateSubscriberCache();
  if (!result.removed) {
    return { ok: false, error: 'not_found' };
  }
  return { ok: true, chatIds: result.chatIds };
}
