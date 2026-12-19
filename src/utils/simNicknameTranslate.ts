import type { GameServerId } from '../config/gameServers';

/** Target languages for admin sim-player nickname translation. */
export type SimNicknameTranslateTarget = 'zh' | 'ru' | 'pl' | 'ar' | 'es';

export const SIM_NICKNAME_TRANSLATE_OPTIONS: {
  id: SimNicknameTranslateTarget;
  label: string;
}[] = [
  { id: 'zh', label: '中文' },
  { id: 'ru', label: 'Русский' },
  { id: 'pl', label: 'Polski' },
  { id: 'ar', label: 'العربية' },
  { id: 'es', label: 'Español' },
];

/** Suggested translation target from the selected game server. */
export function defaultTranslateTargetForServer(
  serverId: GameServerId
): SimNicknameTranslateTarget {
  switch (serverId) {
    case 'asia':
      return 'zh';
    case 'europe':
      return 'pl';
    case 'latam':
      return 'es';
    default:
      return 'es';
  }
}

/** Admin writes nicknames in Spanish; MyMemory langpair source. */
export const SIM_NICKNAME_SOURCE_LANG = 'es';

const MYMEMORY_TARGETS: Record<SimNicknameTranslateTarget, string> = {
  zh: 'zh-CN',
  ru: 'ru',
  pl: 'pl',
  ar: 'ar',
  es: 'es',
};

function isMyMemoryError(text: string): boolean {
  return /INVALID SOURCE LANGUAGE|INVALID TARGET LANGUAGE|QUERY LENGTH LIMIT|MYMEMORY WARNING/i.test(
    text
  );
}

/** Dev/local: translate Spanish nickname via MyMemory (same as server). */
export async function translateSimNicknameFromSpanish(
  text: string,
  target: SimNicknameTranslateTarget
): Promise<string> {
  const trimmed = text.trim();
  if (!trimmed) {
    throw new Error('text_required');
  }
  const dest = MYMEMORY_TARGETS[target];
  if (SIM_NICKNAME_SOURCE_LANG === dest) {
    return sanitizeSimNicknameInput(trimmed);
  }
  const langpair = `${SIM_NICKNAME_SOURCE_LANG}|${dest}`;
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(trimmed)}&langpair=${langpair}`;
  const resp = await fetch(url);
  if (!resp.ok) {
    throw new Error('translation_unavailable');
  }
  const json = (await resp.json()) as {
    responseStatus?: number | string;
    responseData?: { translatedText?: string };
  };
  const status = Number(json.responseStatus);
  const translated = json.responseData?.translatedText?.trim();
  if (status !== 200 || !translated || isMyMemoryError(translated)) {
    throw new Error('translation_failed');
  }
  return sanitizeSimNicknameInput(translated);
}

/** Client-side sanitize (server re-validates). */
export function sanitizeSimNicknameInput(raw: string): string {
  const s = raw
    .trim()
    .replace(/\s+/g, '_')
    .replace(/[^\p{L}\p{N}_]/gu, '');
  const graphemes = [...s];
  if (graphemes.length < 3) {
    throw new Error('nickname_too_short');
  }
  return graphemes.slice(0, 16).join('');
}
