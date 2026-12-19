import type { CryptoNewsArticle } from '../types/news';

export function insertEditorialArticles<T extends Pick<CryptoNewsArticle, 'slug'>>(
  articles: T[],
  editorials: T[],
  positions: number[]
): T[] {
  const slugs = new Set(editorials.map((item) => item.slug));
  const rest = articles.filter((item) => !slugs.has(item.slug));
  const merged = [...rest];

  editorials.forEach((editorial, index) => {
    const at = Math.min(positions[index] ?? index, merged.length);
    merged.splice(at, 0, editorial);
  });

  return merged;
}

export function findEditorialBySlug(
  slug: string,
  language: string,
  getters: Array<(lang: string) => CryptoNewsArticle>
): CryptoNewsArticle | undefined {
  for (const getArticle of getters) {
    const article = getArticle(language);
    if (article.slug === slug) return article;
  }
  return undefined;
}
