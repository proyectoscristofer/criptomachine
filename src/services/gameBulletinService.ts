import { resolveBulletinLocale } from '../config/gameBulletinLocale';
import {
  bulletinTagKeyForSlug,
  canonicalBulletinSlug,
  findBulletinUpdate,
  getBulletinMilestoneArticles,
  getBulletinPatchArticles,
  getBulletinUpdateArticles,
  isBulletinSlug,
  type BulletinArticle,
} from '../config/gameBulletinUpdates';

export interface GameBulletinFeed {
  updatedAt: string;
  articles: BulletinArticle[];
  milestones: BulletinArticle[];
  patches: BulletinArticle[];
}

export function bulletinTagKey(slug: string): string {
  return bulletinTagKeyForSlug(slug);
}

export function getBulletinArticles(language: string): BulletinArticle[] {
  return getBulletinUpdateArticles(language);
}

export function fetchGameBulletinFeed(language: string): GameBulletinFeed {
  return {
    articles: getBulletinArticles(language),
    milestones: getBulletinMilestoneArticles(language),
    patches: getBulletinPatchArticles(language),
    updatedAt: new Date().toISOString(),
  };
}

export function findBulletinArticle(
  slug: string,
  language: string
): BulletinArticle | undefined {
  const lang = resolveBulletinLocale(language);
  return findBulletinUpdate(slug, lang);
}

export { canonicalBulletinSlug, isBulletinSlug };
export type { BulletinArticle };
