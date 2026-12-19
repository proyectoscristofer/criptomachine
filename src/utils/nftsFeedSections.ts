import type { CryptoNewsArticle } from '../types/news';
import { isMcmAllianceSlug } from '../config/mcmAllianceEditorial';
import { isMcmEditorialSlug } from '../config/nftsEditorial';

export function isMcmGameArticle(
  article: Pick<CryptoNewsArticle, 'slug' | 'editorial'>
): boolean {
  return Boolean(article.editorial) || isMcmAllianceSlug(article.slug) || isMcmEditorialSlug(article.slug);
}

/** Noticias del ecosistema (sin editoriales de Cripto Machine). */
export function spotlightNftsArticles(articles: CryptoNewsArticle[]): CryptoNewsArticle[] {
  return articles.filter((a) => !isMcmGameArticle(a));
}

export function mcmGameArticles(articles: CryptoNewsArticle[]): CryptoNewsArticle[] {
  return articles.filter((a) => isMcmGameArticle(a));
}
