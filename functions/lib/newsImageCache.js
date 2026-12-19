"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.EDITORIAL_IMAGE_SOURCES = void 0;
exports.cacheArticleImages = cacheArticleImages;
exports.cacheEditorialImages = cacheEditorialImages;
const node_crypto_1 = require("node:crypto");
const v2_1 = require("firebase-functions/v2");
const sharp_1 = __importDefault(require("sharp"));
const firebaseAdmin_1 = require("./firebaseAdmin");
const IMAGE_FETCH_TIMEOUT_MS = 25000;
const MAX_WIDTH = 1200;
const WEBP_QUALITY = 82;
const CONCURRENCY = 6;
const CACHE_CONTROL = 'public, max-age=31536000, immutable';
/** Imágenes editoriales servidas en el sitio de medios — se cachean en Storage. */
exports.EDITORIAL_IMAGE_SOURCES = [
    {
        storagePath: 'news-images/editorial/alianza-socios-1.webp',
        sourceUrl: 'https://polkan-news.web.app/news-images/editorial/alianza-socios-1.webp',
    },
    {
        storagePath: 'news-images/editorial/alianza-socios-2.webp',
        sourceUrl: 'https://polkan-news.web.app/news-images/editorial/alianza-socios-2.webp',
    },
];
function getBucket() {
    return firebaseAdmin_1.admin.storage().bucket();
}
let bucketReady = null;
async function isBucketReady() {
    if (bucketReady !== null)
        return bucketReady;
    try {
        const [exists] = await getBucket().exists();
        bucketReady = exists;
        if (!exists) {
            v2_1.logger.warn('newsImageCache: Storage bucket not provisioned — using source URLs');
        }
    }
    catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        v2_1.logger.warn('newsImageCache: bucket check failed', { msg });
        bucketReady = false;
    }
    return bucketReady;
}
function isOurStorageUrl(url) {
    return (url.includes('firebasestorage.googleapis.com') ||
        url.includes('storage.googleapis.com'));
}
function publicUrl(storagePath) {
    const bucket = getBucket().name;
    return `https://firebasestorage.googleapis.com/v0/b/${bucket}/o/${encodeURIComponent(storagePath)}?alt=media`;
}
function storagePathForArticle(slug, sourceUrl) {
    const safe = slug.replace(/[^a-z0-9-]/gi, '-').replace(/-+/g, '-').slice(0, 72);
    const hash = (0, node_crypto_1.createHash)('sha256').update(sourceUrl).digest('hex').slice(0, 10);
    return `news-images/polkan/${safe || 'article'}-${hash}.webp`;
}
async function fetchImageBuffer(sourceUrl) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), IMAGE_FETCH_TIMEOUT_MS);
    try {
        const res = await fetch(sourceUrl, {
            signal: controller.signal,
            headers: {
                'User-Agent': 'PolkanNews-ImageCache/1.0',
                Accept: 'image/*',
            },
            redirect: 'follow',
        });
        if (!res.ok) {
            throw new Error(`Image HTTP ${res.status}`);
        }
        const buf = Buffer.from(await res.arrayBuffer());
        if (buf.length < 64)
            throw new Error('Image too small');
        return buf;
    }
    finally {
        clearTimeout(timer);
    }
}
async function toWebp(input) {
    return (0, sharp_1.default)(input)
        .rotate()
        .resize({ width: MAX_WIDTH, withoutEnlargement: true })
        .webp({ quality: WEBP_QUALITY, effort: 4 })
        .toBuffer();
}
async function uploadWebp(storagePath, webp) {
    const file = getBucket().file(storagePath);
    await file.save(webp, {
        resumable: false,
        metadata: {
            contentType: 'image/webp',
            cacheControl: CACHE_CONTROL,
        },
    });
    return publicUrl(storagePath);
}
async function resolveCachedImage(storagePath, sourceUrl) {
    if (!sourceUrl?.trim())
        return undefined;
    if (isOurStorageUrl(sourceUrl))
        return sourceUrl;
    if (!(await isBucketReady()))
        return sourceUrl;
    const file = getBucket().file(storagePath);
    let exists = false;
    try {
        [exists] = await file.exists();
    }
    catch {
        return sourceUrl;
    }
    if (exists)
        return publicUrl(storagePath);
    try {
        const raw = await fetchImageBuffer(sourceUrl);
        const webp = await toWebp(raw);
        const url = await uploadWebp(storagePath, webp);
        v2_1.logger.info('newsImageCache uploaded', { storagePath, bytes: webp.length });
        return url;
    }
    catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        v2_1.logger.warn('newsImageCache failed', { storagePath, sourceUrl, msg });
        return sourceUrl;
    }
}
async function mapPool(items, limit, fn) {
    const results = new Array(items.length);
    let index = 0;
    async function worker() {
        while (index < items.length) {
            const i = index++;
            results[i] = await fn(items[i]);
        }
    }
    await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => worker()));
    return results;
}
async function cacheArticleImages(articles) {
    if (!(await isBucketReady()))
        return articles;
    return mapPool(articles, CONCURRENCY, async (article) => {
        if (!article.imageUrl || isOurStorageUrl(article.imageUrl)) {
            return article;
        }
        const path = storagePathForArticle(article.slug, article.imageUrl);
        const cached = await resolveCachedImage(path, article.imageUrl);
        return cached ? { ...article, imageUrl: cached } : article;
    });
}
async function cacheEditorialImages() {
    if (!(await isBucketReady()))
        return;
    await mapPool([...exports.EDITORIAL_IMAGE_SOURCES], 2, async (item) => {
        await resolveCachedImage(item.storagePath, item.sourceUrl);
    });
}
//# sourceMappingURL=newsImageCache.js.map