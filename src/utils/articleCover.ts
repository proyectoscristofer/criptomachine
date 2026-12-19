import type { CryptoNewsArticle } from '../types/news';

/** Placeholder visual cuando el RSS no trae imagen. */
const CATEGORY_GRADIENT: Record<string, string> = {
  markets: 'linear-gradient(135deg, #1a3a5c 0%, #0d1f33 100%)',
  finance: 'linear-gradient(135deg, #1e4d3a 0%, #0f261c 100%)',
  policy: 'linear-gradient(135deg, #4a2c4e 0%, #261629 100%)',
  tech: 'linear-gradient(135deg, #2c3e6b 0%, #151d33 100%)',
  gaming: 'linear-gradient(135deg, #3d2a6b 0%, #1a1233 100%)',
  opinion: 'linear-gradient(135deg, #5c3d1a 0%, #2e1f0d 100%)',
  press: 'linear-gradient(135deg, #3a3a3a 0%, #1a1a1a 100%)',
};

const DEFAULT_GRADIENT = 'linear-gradient(135deg, #2a2a2a 0%, #141414 100%)';

export function articleCoverStyle(article: Pick<CryptoNewsArticle, 'imageUrl' | 'category'>): {
  backgroundImage?: string;
  background?: string;
} {
  if (article.imageUrl) {
    return { backgroundImage: `url(${article.imageUrl})` };
  }
  const gradient = CATEGORY_GRADIENT[article.category] ?? DEFAULT_GRADIENT;
  return { background: gradient };
}

export function hasArticleImage(article: Pick<CryptoNewsArticle, 'imageUrl'>): boolean {
  return Boolean(article.imageUrl?.trim());
}
