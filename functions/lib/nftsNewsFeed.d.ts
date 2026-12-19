interface StoredArticle {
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
    live?: boolean;
}
interface StoredFeed {
    updatedAt: string;
    source: 'mixed';
    sourceUrl: string;
    articles: StoredArticle[];
}
export declare function syncNftsNewsFeed(): Promise<StoredFeed>;
export declare const syncNftsNewsFeedCron: import("firebase-functions/v2/scheduler").ScheduleFunction;
export declare const getNftsNews: import("firebase-functions/v2/https").HttpsFunction;
export {};
//# sourceMappingURL=nftsNewsFeed.d.ts.map