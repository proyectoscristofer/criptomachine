export interface NftsRssSource {
    key: string;
    url: string;
    slugPrefix: string;
    topicFilter?: RegExp;
}
export declare const NFTS_RSS_SOURCES: NftsRssSource[];
export declare const NFTS_FEED_MAX_ARTICLES = 48;
export interface NftsRssArticle {
    id: string;
    slug: string;
    title: string;
    excerpt: string;
    body: string;
    category: string;
    sentiment: 'positive' | 'negative' | 'neutral';
    publishedAt: string;
    sourceUrl: string;
    imageUrl?: string;
    author?: string;
    sourceKey: string;
}
export declare function mergeNftsRssArticles(articles: NftsRssArticle[]): NftsRssArticle[];
export declare function fetchAllNftsRssArticles(): Promise<NftsRssArticle[]>;
//# sourceMappingURL=nftsRssFeeds.d.ts.map