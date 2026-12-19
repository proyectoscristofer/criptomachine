import { canonicalBulletinSlug } from './gameBulletinUpdates';
import { MCM_EDITORIAL_SLUG, isMcmEditorialSlug } from './nftsEditorial';

/** Slug canónico para entradas del boletín MCM. */
export function canonicalNewsArticleSlug(slug: string): string {
  return canonicalBulletinSlug(slug);
}

/** Slug canónico en inglés para artículos editoriales de NFTS. */
export function canonicalNftsArticleSlug(slug: string): string {
  if (isMcmEditorialSlug(slug)) return MCM_EDITORIAL_SLUG;
  return slug;
}
