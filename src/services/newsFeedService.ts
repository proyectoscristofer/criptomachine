import type { CryptoNewsFeed } from '../types/news';
import { POLKAN_TODAY } from '../config/polkanToday';
import { getPolkanEditorialArticle, POLKAN_EDITORIAL_SLUG, isPolkanEditorialSlug } from '../config/polkanEditorial';
import {
  getMcmAllianceArticle,
  isMcmAllianceSlug,
  MCM_ALLIANCE_SLUG,
} from '../config/mcmAllianceEditorial';
import { parseNewsRss } from '../utils/rssParser';
import { FUNCTIONS_REGION, firebaseConfig } from '../config/firebase';

const CACHE_TTL_MS = 6 * 60 * 60 * 1000;

let memoryCache: { feed: CryptoNewsFeed; at: number; language: string } | null = null;

function mergePolkanFeed(base: CryptoNewsFeed, language: string): CryptoNewsFeed {
  const gameArticles = [getMcmAllianceArticle(language), getPolkanEditorialArticle(language)];
  const editorialSlugs = new Set([
    ...gameArticles.map((a) => a.slug),
    POLKAN_EDITORIAL_SLUG,
    MCM_ALLIANCE_SLUG,
  ]);
  const rest = base.articles.filter((a) => !editorialSlugs.has(a.slug));
  return {
    ...base,
    articles: [...rest, ...gameArticles],
  };
}

/** Artículos del feed RSS (sin editoriales del juego en primer plano). */
export function spotlightArticles(feed: CryptoNewsFeed): CryptoNewsFeed['articles'] {
  return feed.articles.filter((a) => !a.editorial);
}

function getCloudFeedUrl(): string | null {
  const projectId = firebaseConfig.projectId?.trim();
  if (!projectId) return null;
  return `https://${FUNCTIONS_REGION}-${projectId}.cloudfunctions.net/getCryptoNews`;
}

async function fetchFromCloud(refresh = false): Promise<CryptoNewsFeed | null> {
  const url = getCloudFeedUrl();
  if (!url) return null;
  const endpoint = refresh ? `${url}?refresh=1` : url;
  const res = await fetch(endpoint, { headers: { Accept: 'application/json' } });
  if (!res.ok) return null;
  const json = (await res.json()) as { success?: boolean; data?: CryptoNewsFeed };
  return json.success && json.data ? json.data : null;
}

async function fetchRssDirect(): Promise<CryptoNewsFeed> {
  const proxyUrl = '/api/polkan-rss';
  let res = await fetch(proxyUrl, { headers: { Accept: 'application/xml' } }).catch(() => null);
  if (!res?.ok) {
    res = await fetch(POLKAN_TODAY.rssUrl, { headers: { Accept: 'application/xml' } });
  }
  if (!res.ok) throw new Error(`RSS fetch failed (${res.status})`);
  const xml = await res.text();
  const articles = parseNewsRss(xml).slice(0, 40);
  return {
    updatedAt: new Date().toISOString(),
    source: 'bitsmedia',
    sourceUrl: POLKAN_TODAY.rssUrl,
    articles,
    tickers: [
      { symbol: 'BTC/RUB', price: 5_143_802, change: 1.8 },
      { symbol: 'BTC', price: 66_863, change: 1.8 },
      { symbol: 'ETH', price: 2_485, change: 1.2 },
    ],
  };
}

export async function fetchCryptoNewsFeed(options?: {
  refresh?: boolean;
  force?: boolean;
  language?: string;
}): Promise<CryptoNewsFeed> {
  const force = options?.force ?? false;
  const refresh = options?.refresh ?? false;
  const language = options?.language ?? 'ru';

  if (
    !force &&
    memoryCache &&
    memoryCache.language === language &&
    Date.now() - memoryCache.at < CACHE_TTL_MS
  ) {
    return memoryCache.feed;
  }

  const fromCloud = await fetchFromCloud(refresh).catch(() => null);
  const base = fromCloud ?? (await fetchRssDirect());
  const feed = mergePolkanFeed(base, language);
  memoryCache = { feed, at: Date.now(), language };
  return feed;
}

export function findArticleBySlug(
  feed: CryptoNewsFeed,
  slug: string,
  language = 'ru'
): CryptoNewsFeed['articles'][number] | undefined {
  const found = feed.articles.find((a) => a.slug === slug);
  if (found) return found;
  if (isMcmAllianceSlug(slug)) return getMcmAllianceArticle(language);
  if (isPolkanEditorialSlug(slug)) return getPolkanEditorialArticle(language);
  return undefined;
}

export function gameEditorialArticles(feed: CryptoNewsFeed): CryptoNewsFeed['articles'] {
  return feed.articles
    .filter((a) => a.editorial)
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
}

export function articlesByCategory(
  feed: CryptoNewsFeed,
  category: CryptoNewsFeed['articles'][number]['category'],
  limit = 4
) {
  return feed.articles
    .filter((a) => a.category === category && !a.editorial)
    .slice(0, limit);
}
