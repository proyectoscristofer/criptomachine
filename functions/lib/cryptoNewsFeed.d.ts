/** Feed RSS + imágenes en Storage — actualización cada 6 horas. */
export declare const NEWS_FEED_STALE_MS: number;
declare const DEFAULT_TICKERS: {
    symbol: string;
    price: number;
    change: number;
}[];
type NewsCategory = 'markets' | 'finance' | 'policy' | 'tech' | 'opinion' | 'press';
type NewsSentiment = 'positive' | 'negative' | 'neutral';
interface StoredArticle {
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
}
interface StoredFeed {
    updatedAt: string;
    source: 'bitsmedia';
    sourceUrl: string;
    articles: StoredArticle[];
    tickers: typeof DEFAULT_TICKERS;
}
export declare function syncPolkanNewsFeed(): Promise<StoredFeed>;
/** Синхронизация RSS Bits.media для Polkan News (cada 6 h + WebP en Storage). */
export declare const syncCryptoNewsFeed: import("firebase-functions/v2/scheduler").ScheduleFunction;
/** Публичный feed Polkan News. */
export declare const getCryptoNews: import("firebase-functions/v2/https").HttpsFunction;
export {};
//# sourceMappingURL=cryptoNewsFeed.d.ts.map