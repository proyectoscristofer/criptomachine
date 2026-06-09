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
