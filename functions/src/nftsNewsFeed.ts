import { logger } from 'firebase-functions/v2';
import { onRequest } from 'firebase-functions/v2/https';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { db } from './firebaseAdmin';
import { applyFeaturedImages, fetchGamingFeaturedImageMap } from './gamingFeedImages';
import { fetchAllNftsRssArticles, NFTS_RSS_SOURCES } from './nftsRssFeeds';

const FEED_DOC = 'system/nftsNewsFeed';
const STALE_MS = 20 * 60 * 1000;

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

export async function syncNftsNewsFeed(): Promise<StoredFeed> {
  const [articles, imageMap] = await Promise.all([
    fetchAllNftsRssArticles(),
    fetchGamingFeaturedImageMap().catch(() => new Map<string, string>()),
  ]);
  const enriched = applyFeaturedImages(articles, imageMap);
  const withImages = enriched.filter((a) => a.imageUrl).length;
  const feed: StoredFeed = {
    updatedAt: new Date().toISOString(),
    source: 'mixed',
    sourceUrl: NFTS_RSS_SOURCES.map((s) => s.url).join(','),
    articles: enriched,
  };
  await db.doc(FEED_DOC).set(feed, { merge: false });
  logger.info('syncNftsNewsFeed', {
    count: enriched.length,
    imageMapSize: imageMap.size,
    withImages,
    sources: NFTS_RSS_SOURCES.length,
  });
  return feed;
}

async function readCachedFeed(): Promise<StoredFeed | null> {
  const snap = await db.doc(FEED_DOC).get();
  if (!snap.exists) return null;
  return snap.data() as StoredFeed;
}

async function ensureArticleImages(feed: StoredFeed): Promise<StoredFeed> {
  if (!feed.articles.some((a) => !a.imageUrl)) return feed;
  try {
    const imageMap = await fetchGamingFeaturedImageMap();
    return { ...feed, articles: applyFeaturedImages(feed.articles, imageMap) };
  } catch {
    return feed;
  }
}

async function getFeedFresh(force = false): Promise<StoredFeed> {
  const cached = await readCachedFeed();
  const stale =
    !cached ||
    Date.now() - Date.parse(cached.updatedAt) > STALE_MS ||
    cached.articles.length === 0;

  if (!force && cached && !stale) {
    return cached;
  }

  try {
    return await syncNftsNewsFeed();
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    logger.error('syncNftsNewsFeed failed', { msg });
    if (cached) return cached;
    throw err;
  }
}

export const syncNftsNewsFeedCron = onSchedule(
  {
    schedule: 'every 20 minutes',
    region: 'us-central1',
    timeoutSeconds: 120,
  },
  async () => {
    try {
      await syncNftsNewsFeed();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      logger.error('syncNftsNewsFeedCron failed', { msg });
    }
  }
);

export const getNftsNews = onRequest(
  {
    cors: true,
    invoker: 'public',
    region: 'us-central1',
    timeoutSeconds: 120,
  },
  async (req, res) => {
    res.set('Access-Control-Allow-Origin', '*');
    res.set('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.set('Cache-Control', 'public, max-age=300');

    if (req.method === 'OPTIONS') {
      res.status(204).send('');
      return;
    }
    if (req.method !== 'GET') {
      res.status(405).json({ success: false, message: 'GET only' });
      return;
    }

    const refresh = String(req.query.refresh ?? '') === '1';
    try {
      let feed = await getFeedFresh(refresh);
      feed = await ensureArticleImages(feed);
      res.status(200).json({ success: true, data: feed });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      res.status(503).json({ success: false, message: msg });
    }
  }
);
