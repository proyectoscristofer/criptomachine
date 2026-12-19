export declare function extractFirstImgUrl(html: string): string | undefined;
export declare function getImageFromRssItemBlock(block: string, getTag: (b: string, tag: string) => string): string | undefined;
export declare function fetchGamingFeaturedImageMap(perPage?: number): Promise<Map<string, string>>;
export declare function applyFeaturedImages<T extends {
    slug: string;
    imageUrl?: string;
}>(articles: T[], imageMap: Map<string, string>): T[];
//# sourceMappingURL=gamingFeedImages.d.ts.map