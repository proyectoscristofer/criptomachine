export type AppLanguage = 'zh' | 'ru' | 'pl' | 'es';

export const LANGUAGE_STORAGE_KEY = 'mcm-language';
export const LANGUAGE_READY_KEY = 'mcm-language-ready';
export const LANGUAGE_CHANGE_EVENT = 'mcm-language-change';
export const LANGUAGE_READY_EVENT = 'mcm-language-ready-change';

export const SUPPORTED_LANGUAGES: {
  code: AppLanguage;
  label: string;
  flagSrc: string;
  /** RGB triplet for glow / hologram accents */
  accentRgb: string;
}[] = [
  { code: 'zh', label: '中文', flagSrc: '/flags/zh.webp', accentRgb: '220, 38, 38' },
  { code: 'ru', label: 'Русский', flagSrc: '/flags/ru.webp', accentRgb: '0, 87, 184' },
  { code: 'pl', label: 'Polski', flagSrc: '/flags/pl.webp', accentRgb: '220, 20, 60' },
  { code: 'es', label: 'Español', flagSrc: '/flags/es.webp', accentRgb: '200, 16, 46' },
];

export function getSavedLanguage(): AppLanguage | null {
  if (typeof localStorage === 'undefined') return null;
  const raw = localStorage.getItem(LANGUAGE_STORAGE_KEY);
  if (raw === 'zh' || raw === 'ru' || raw === 'pl' || raw === 'es') return raw;
  return null;
}

export function hasLanguageBeenChosen(): boolean {
  if (typeof localStorage === 'undefined') return true;
  return localStorage.getItem(LANGUAGE_READY_KEY) === '1';
}

export function setLanguage(lang: AppLanguage): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
  window.dispatchEvent(new Event(LANGUAGE_CHANGE_EVENT));
}

export function confirmLanguageChoice(): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(LANGUAGE_READY_KEY, '1');
  window.dispatchEvent(new Event(LANGUAGE_READY_EVENT));
}

export function subscribeLanguageReady(onChange: () => void): () => void {
  const handler = () => onChange();
  window.addEventListener(LANGUAGE_READY_EVENT, handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener(LANGUAGE_READY_EVENT, handler);
    window.removeEventListener('storage', handler);
  };
}
