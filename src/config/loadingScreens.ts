import depositoCiclo from '../assets/loading/deposito-ciclo.webp';
import referidos from '../assets/loading/referidos.webp';
import metaBot from '../assets/loading/meta-bot.webp';
import fusionLab from '../assets/loading/fusion-lab.webp';
import marketplace from '../assets/loading/marketplace.webp';
import inventoryUpdate from '../assets/loading/inventory-update.webp';

import type { AppLanguage } from '../i18n/language';

/** Promotional loading art (Instagram-style). Same slides for all locales. */
const PROMO_LOADING_ART = [
  depositoCiclo,
  referidos,
  metaBot,
  fusionLab,
  marketplace,
  inventoryUpdate,
] as const;

/** Locale-specific loading art (GTA-style). Shown only after server selection. */
export const LOADING_ART_BY_LANG = {
  es: PROMO_LOADING_ART,
  pl: PROMO_LOADING_ART,
  ru: PROMO_LOADING_ART,
  zh: PROMO_LOADING_ART,
} as const satisfies Record<AppLanguage, readonly string[]>;

export const LOADING_ART_URLS = [...PROMO_LOADING_ART] as string[];

export const LOADING_TIP_KEYS = [
  'app.loading.tips.depositFlow',
  'app.loading.tips.referralBoost',
  'app.loading.tips.metaBot',
  'app.loading.tips.fusion',
  'app.loading.tips.marketplace',
  'app.loading.tips.inventory',
  'app.loading.tips.treasury',
  'app.loading.tips.hardware',
  'app.loading.tips.mining',
  'app.loading.tips.pool',
  'app.loading.tips.partners',
  'app.loading.tips.playerBackend',
  'app.loading.tips.energy',
  'app.loading.tips.referrals',
] as const;

function resolveLanguage(lang: string): AppLanguage {
  if (lang === 'zh') return 'zh';
  if (lang === 'ru') return 'ru';
  if (lang === 'pl') return 'pl';
  return 'es';
}

export function pickLoadingImageForLanguage(lang: string, seed = 0): string {
  const set = LOADING_ART_BY_LANG[resolveLanguage(lang)];
  return set[Math.abs(seed) % set.length];
}

export function getLoadingImagesForLanguage(lang: string): readonly string[] {
  return LOADING_ART_BY_LANG[resolveLanguage(lang)];
}

export function pickLoadingTipIndex(seed = 0): number {
  return Math.abs(seed) % LOADING_TIP_KEYS.length;
}
