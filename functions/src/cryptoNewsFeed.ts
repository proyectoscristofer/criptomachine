import { logger } from 'firebase-functions/v2';
import { onRequest } from 'firebase-functions/v2/https';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { db } from './firebaseAdmin';
import { cacheArticleImages, cacheEditorialImages } from './newsImageCache';
import { getImageFromRssItemBlock } from './gamingFeedImages';

const BITS_MEDIA_RSS_URL = 'https://www.bits.media/rss2/';
const FEED_DOC = 'system/newsFeed';
/** Feed RSS + imágenes en Storage — actualización cada 6 horas. */
export const NEWS_FEED_STALE_MS = 6 * 60 * 60 * 1000;
const STALE_MS = NEWS_FEED_STALE_MS;
const FETCH_TIMEOUT_MS = 20_000;

const DEFAULT_TICKERS = [
  { symbol: 'BTC/RUB', price: 5_143_802, change: 1.8 },
  { symbol: 'BTC', price: 66_863, change: 1.8 },
  { symbol: 'ETH', price: 2485, change: 1.2 },
];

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

function decodeEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'");
}

function stripCdata(raw: string): string {
  const trimmed = raw.trim();
  const match = trimmed.match(/^<!\[CDATA\[([\s\S]*)\]\]>$/);
  return decodeEntities(match ? match[1]!.trim() : trimmed);
}

function getTag(block: string, tag: string): string {
  const re = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, 'i');
  const m = block.match(re);
  return m ? stripCdata(m[1]!) : '';
}

function getAllCategories(block: string): string[] {
  const re = /<category[^>]*>([\s\S]*?)<\/category>/gi;
  const out: string[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(block)) !== null) {
    out.push(stripCdata(m[1]!));
  }
  return out;
}

function getMediaUrl(block: string): string | undefined {
  const url = getImageFromRssItemBlock(block, getTag);
  return url?.replace(/&amp;/g, '&');
}

function slugFromUrl(url: string): string {
  try {
    const path = new URL(url).pathname.replace(/\/$/, '');
    return path.split('/').filter(Boolean).pop() ?? 'article';
  } catch {
    return 'article';
  }
}

function htmlToText(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<[^>]+>/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function mapCategory(categories: string[], link: string): NewsCategory {
  const blob = `${categories.join(' ')} ${link}`.toLowerCase();
  if (blob.includes('мнен') || blob.includes('opinion')) return 'opinion';
  if (blob.includes('регулир') || blob.includes('закон') || blob.includes('policy')) {
    return 'policy';
  }
  if (blob.includes('финанс') || blob.includes('finance') || blob.includes('инвест')) {
    return 'finance';
  }
  if (
    blob.includes('техн') ||
    blob.includes('блокчейн') ||
    blob.includes('blockchain') ||
    blob.includes('майнинг') ||
    blob.includes('tech')
  ) {
    return 'tech';
  }
  if (blob.includes('press') || blob.includes('релиз')) return 'press';
  return 'markets';
}

function inferSentiment(title: string): NewsSentiment {
  const t = title.toLowerCase();
  if (
    /\b(рост|выше|рекорд|вырос|rally|surge|climb|high)\b/.test(t) &&
    !/\b(упал|обвал|crash|fall|drop|hack)\b/.test(t)
  ) {
    return 'positive';
  }
  if (/\b(упал|обвал|падени|crash|fall|drop|hack|мошенн)\b/.test(t)) {
    return 'negative';
  }
  return 'neutral';
}

function parseRss(xml: string): StoredArticle[] {
  const items = xml.split(/<item\b/i).slice(1);
  const articles: StoredArticle[] = [];

  for (const chunk of items) {
    const block = `<item${chunk}`;
    const title = getTag(block, 'title');
    const link = getTag(block, 'link');
    if (!title || !link) continue;

    const categories = getAllCategories(block);
    const description = htmlToText(getTag(block, 'description'));
    const contentEncoded = htmlToText(getTag(block, 'content:encoded'));
    const body = contentEncoded || description;
    const excerpt = description || body.slice(0, 320);

    articles.push({
      id: getTag(block, 'guid') || link,
      slug: slugFromUrl(link),
      title,
      excerpt,
      body: body || excerpt,
      category: mapCategory(categories, link),
      sentiment: inferSentiment(title),
      publishedAt: new Date(Date.parse(getTag(block, 'pubDate')) || Date.now()).toISOString(),
      sourceUrl: link,
      imageUrl: getMediaUrl(block)?.replace(/&amp;/g, '&'),
      author: getTag(block, 'dc:creator') || undefined,
      live: /live|онлайн|в эфире/i.test(title),
    });
  }

  return articles.sort(
    (a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt)
  );
}

async function fetchRssXml(): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(BITS_MEDIA_RSS_URL, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'PolkanNews-Sync/1.0 (+https://studio-504420323-4ac72.web.app)',
        Accept: 'application/rss+xml, application/xml, text/xml',
      },
    });
    if (!res.ok) {
      throw new Error(`Bits.media RSS HTTP ${res.status}`);
    }
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

export async function syncPolkanNewsFeed(): Promise<StoredFeed> {
  const xml = await fetchRssXml();
  const parsed = parseRss(xml).slice(0, 40);
  const articles = await cacheArticleImages(parsed);
  await cacheEditorialImages().catch((err: unknown) => {
    const msg = err instanceof Error ? err.message : String(err);
    logger.warn('cacheEditorialImages failed', { msg });
  });
  const feed: StoredFeed = {
    updatedAt: new Date().toISOString(),
    source: 'bitsmedia',
    sourceUrl: BITS_MEDIA_RSS_URL,
    articles,
    tickers: DEFAULT_TICKERS,
  };
  await db.doc(FEED_DOC).set(feed, { merge: false });
  logger.info('syncPolkanNewsFeed', { count: articles.length });
  return feed;
}

async function readCachedFeed(): Promise<StoredFeed | null> {
  const snap = await db.doc(FEED_DOC).get();
  if (!snap.exists) return null;
  return snap.data() as StoredFeed;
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
    return await syncPolkanNewsFeed();
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    logger.error('syncPolkanNewsFeed failed', { msg });
    if (cached) return cached;
    throw err;
  }
}

function setCors(res: import('express').Response) {
  res.set('Access-Control-Allow-Origin', '*');
  res.set('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.set('Access-Control-Allow-Headers', 'Content-Type');
  res.set('Cache-Control', 'public, max-age=300');
}

/** Синхронизация RSS Bits.media для Polkan News (cada 6 h + WebP en Storage). */
export const syncCryptoNewsFeed = onSchedule(
  {
    schedule: 'every 6 hours',
    region: 'us-central1',
    timeoutSeconds: 300,
    memory: '1GiB',
  },
  async () => {
    try {
      await syncPolkanNewsFeed();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      logger.error('syncCryptoNewsFeed cron failed', { msg });
    }
  }
);

/** Публичный feed Polkan News. */
export const getCryptoNews = onRequest(
  {
    cors: true,
    invoker: 'public',
    region: 'us-central1',
    timeoutSeconds: 120,
    memory: '512MiB',
  },
  async (req, res) => {
    setCors(res);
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
      const feed = await getFeedFresh(refresh);
      res.status(200).json({ success: true, data: feed });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      res.status(503).json({ success: false, message: msg });
    }
  }
);
