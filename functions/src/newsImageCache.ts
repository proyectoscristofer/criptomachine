import { createHash } from 'node:crypto';
import { logger } from 'firebase-functions/v2';
import sharp from 'sharp';
import { admin } from './firebaseAdmin';

const IMAGE_FETCH_TIMEOUT_MS = 25_000;
const MAX_WIDTH = 1200;
const WEBP_QUALITY = 82;
const CONCURRENCY = 6;

const CACHE_CONTROL = 'public, max-age=31536000, immutable';

/** Imágenes editoriales servidas en el sitio de medios — se cachean en Storage. */
export const EDITORIAL_IMAGE_SOURCES = [
  {
    storagePath: 'news-images/editorial/alianza-socios-1.webp',
    sourceUrl: 'https://polkan-news.web.app/news-images/editorial/alianza-socios-1.webp',
  },
  {
    storagePath: 'news-images/editorial/alianza-socios-2.webp',
    sourceUrl: 'https://polkan-news.web.app/news-images/editorial/alianza-socios-2.webp',
  },
] as const;

function getBucket() {
  return admin.storage().bucket();
}

let bucketReady: boolean | null = null;

async function isBucketReady(): Promise<boolean> {
  if (bucketReady !== null) return bucketReady;
  try {
    const [exists] = await getBucket().exists();
    bucketReady = exists;
    if (!exists) {
      logger.warn('newsImageCache: Storage bucket not provisioned — using source URLs');
    }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    logger.warn('newsImageCache: bucket check failed', { msg });
    bucketReady = false;
  }
  return bucketReady;
}

function isOurStorageUrl(url: string): boolean {
  return (
    url.includes('firebasestorage.googleapis.com') ||
    url.includes('storage.googleapis.com')
  );
}

function publicUrl(storagePath: string): string {
  const bucket = getBucket().name;
  return `https://firebasestorage.googleapis.com/v0/b/${bucket}/o/${encodeURIComponent(storagePath)}?alt=media`;
}

function storagePathForArticle(slug: string, sourceUrl: string): string {
  const safe = slug.replace(/[^a-z0-9-]/gi, '-').replace(/-+/g, '-').slice(0, 72);
  const hash = createHash('sha256').update(sourceUrl).digest('hex').slice(0, 10);
  return `news-images/polkan/${safe || 'article'}-${hash}.webp`;
}

async function fetchImageBuffer(sourceUrl: string): Promise<Buffer> {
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
    if (buf.length < 64) throw new Error('Image too small');
    return buf;
  } finally {
    clearTimeout(timer);
  }
}

async function toWebp(input: Buffer): Promise<Buffer> {
  return sharp(input)
    .rotate()
    .resize({ width: MAX_WIDTH, withoutEnlargement: true })
    .webp({ quality: WEBP_QUALITY, effort: 4 })
    .toBuffer();
}

async function uploadWebp(storagePath: string, webp: Buffer): Promise<string> {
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

async function resolveCachedImage(
  storagePath: string,
  sourceUrl: string
): Promise<string | undefined> {
  if (!sourceUrl?.trim()) return undefined;
  if (isOurStorageUrl(sourceUrl)) return sourceUrl;
  if (!(await isBucketReady())) return sourceUrl;

  const file = getBucket().file(storagePath);
  let exists = false;
  try {
    [exists] = await file.exists();
  } catch {
    return sourceUrl;
  }
  if (exists) return publicUrl(storagePath);

  try {
    const raw = await fetchImageBuffer(sourceUrl);
    const webp = await toWebp(raw);
    const url = await uploadWebp(storagePath, webp);
    logger.info('newsImageCache uploaded', { storagePath, bytes: webp.length });
    return url;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    logger.warn('newsImageCache failed', { storagePath, sourceUrl, msg });
    return sourceUrl;
  }
}

async function mapPool<T, R>(
  items: T[],
  limit: number,
  fn: (item: T) => Promise<R>
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let index = 0;

  async function worker() {
    while (index < items.length) {
      const i = index++;
      results[i] = await fn(items[i]!);
    }
  }

  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => worker()));
  return results;
}

export async function cacheArticleImages<
  T extends { slug: string; imageUrl?: string },
>(articles: T[]): Promise<T[]> {
  if (!(await isBucketReady())) return articles;
  return mapPool(articles, CONCURRENCY, async (article) => {
    if (!article.imageUrl || isOurStorageUrl(article.imageUrl)) {
      return article;
    }
    const path = storagePathForArticle(article.slug, article.imageUrl);
    const cached = await resolveCachedImage(path, article.imageUrl);
    return cached ? { ...article, imageUrl: cached } : article;
  });
}

export async function cacheEditorialImages(): Promise<void> {
  if (!(await isBucketReady())) return;
  await mapPool([...EDITORIAL_IMAGE_SOURCES], 2, async (item) => {
    await resolveCachedImage(item.storagePath, item.sourceUrl);
  });
}
