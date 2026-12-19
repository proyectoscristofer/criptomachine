export type NewsCategory =
  | 'markets'
  | 'finance'
  | 'policy'
  | 'tech'
  | 'opinion'
  | 'press';

export type NewsSentiment = 'positive' | 'negative' | 'neutral';

export interface NewsTicker {
  symbol: string;
  price: number;
  change: number;
}

export interface CryptoNewsArticle {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  body: string;
  category: NewsCategory;
  sentiment: NewsSentiment;
  publishedAt: string;
  sourceUrl: string;
  imageUrl?: string;
  author?: string;
  live?: boolean;
  featured?: boolean;
  editorial?: boolean;
}

export interface CryptoNewsFeed {
  updatedAt: string;
  source: 'bitsmedia';
  sourceUrl: string;
  articles: CryptoNewsArticle[];
  tickers: NewsTicker[];
}

/** @deprecated */
export interface NewsArticleMeta extends CryptoNewsArticle {}
