/** Imágenes editoriales servidas en el sitio de medios — se cachean en Storage. */
export declare const EDITORIAL_IMAGE_SOURCES: readonly [{
    readonly storagePath: "news-images/editorial/alianza-socios-1.webp";
    readonly sourceUrl: "https://polkan-news.web.app/news-images/editorial/alianza-socios-1.webp";
}, {
    readonly storagePath: "news-images/editorial/alianza-socios-2.webp";
    readonly sourceUrl: "https://polkan-news.web.app/news-images/editorial/alianza-socios-2.webp";
}];
export declare function cacheArticleImages<T extends {
    slug: string;
    imageUrl?: string;
}>(articles: T[]): Promise<T[]>;
export declare function cacheEditorialImages(): Promise<void>;
//# sourceMappingURL=newsImageCache.d.ts.map