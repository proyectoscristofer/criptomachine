import type { CryptoNewsArticle, CryptoNewsFeed } from '../types/news';
import { isMcmAllianceSlug, getMcmAllianceArticle, MCM_ALLIANCE_SLUG } from '../config/mcmAllianceEditorial';
import { getMcmEditorialArticle, MCM_EDITORIAL_SLUG, isMcmEditorialSlug } from '../config/nftsEditorial';
import { getNftsSiteLocale, resolveNftsSiteLocale } from '../config/nftsSiteLocale';
import { FUNCTIONS_REGION, firebaseConfig } from '../config/firebase';
import {
  applyFeaturedImages,
  fetchGamingFeaturedImageMap,
} from '../utils/gamingFeedImages';

import {
  NFTS_FEED_MAX_ARTICLES,
  NFTS_PRIMARY_RSS_URL,
  NFTS_RSS_SOURCES,
} from '../config/nftsNewsSources';
import { mergeNftsRssArticles, parseNftsRssXml } from '../utils/nftsRssParser';
const CACHE_TTL_MS = 20 * 60 * 1000;
/** Mostrar caché antigua mientras se actualiza en segundo plano. */
const STALE_DISPLAY_MS = 24 * 60 * 60 * 1000;
const CLOUD_FETCH_TIMEOUT_MS = 4_500;
const STORAGE_KEY = 'mcm-nfts-feed-base';
const IMAGE_MAP_TTL_MS = 30 * 60 * 1000;

export interface NftsNewsFeed extends Omit<CryptoNewsFeed, 'source' | 'sourceUrl'> {
  source: 'cryptogames' | 'mixed';
  sourceUrl: string;
}

type BaseFeed = {
  updatedAt: string;
  source: 'cryptogames' | 'mixed';
  sourceUrl: string;
  articles: CryptoNewsArticle[];
};

let memoryCache: { base: BaseFeed; at: number } | null = null;
let imageMapCache: { map: Map<string, string>; at: number } | null = null;
let inflightBase: Promise<BaseFeed> | null = null;
let prefetchPromise: Promise<void> | null = null;
const cacheListeners = new Set<() => void>();

function emitCacheUpdate(): void {
  cacheListeners.forEach((listener) => listener());
}

export function subscribeNftsFeedCache(listener: () => void): () => void {
  cacheListeners.add(listener);
  return () => cacheListeners.delete(listener);
}

function hydrateFromStorage(): void {
  if (typeof localStorage === 'undefined') return;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as { base: BaseFeed; at: number };
    if (Date.now() - parsed.at > STALE_DISPLAY_MS) return;
    if (!memoryCache || memoryCache.at < parsed.at) {
      memoryCache = { base: parsed.base, at: parsed.at };
    }
  } catch {
    // ignore corrupt cache
  }
}

function persistToStorage(base: BaseFeed): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ base, at: Date.now() }));
  } catch {
    // quota or private mode
  }
}

export function getCachedNftsFeed(language: string): NftsNewsFeed | null {
  if (!memoryCache || Date.now() - memoryCache.at > STALE_DISPLAY_MS) return null;
  return mergeNftsFeed(toFeed(memoryCache.base), language);
}

function emptyBaseFeed(): BaseFeed {
  return {
    updatedAt: new Date(0).toISOString(),
    source: 'mixed',
    sourceUrl: NFTS_PRIMARY_RSS_URL,
    articles: [],
  };
}

/** Feed visible al instante: caché o artículos editoriales locales. */
export function getBootstrapNftsFeed(language: string): NftsNewsFeed {
  const cached = getCachedNftsFeed(language);
  if (cached) return cached;
  const base = memoryCache?.base ?? emptyBaseFeed();
  return mergeNftsFeed(toFeed(base), language);
}

export function hasFreshNftsCache(): boolean {
  return Boolean(memoryCache && Date.now() - memoryCache.at < CACHE_TTL_MS);
}

function toFeed(base: BaseFeed): NftsNewsFeed {
  return { ...base, tickers: [] };
}

function getCloudFeedUrl(): string | null {
  const projectId = firebaseConfig.projectId?.trim();
  if (!projectId) return null;
  return `https://${FUNCTIONS_REGION}-${projectId}.cloudfunctions.net/getNftsNews`;
}

let earlyCloudFetch: Promise<BaseFeed | null> | null = null;

function kickEarlyCloudFetch(): void {
  if (earlyCloudFetch || memoryCache) return;
  if (!getCloudFeedUrl()) return;
  earlyCloudFetch = fetchFromCloud(false).catch(() => null);
}

async function resolveCloudFeed(refresh: boolean): Promise<BaseFeed | null> {
  if (!refresh && earlyCloudFetch) {
    const pending = earlyCloudFetch;
    earlyCloudFetch = null;
    return pending;
  }
  return fetchFromCloud(refresh).catch(() => null);
}
async function fetchFromCloud(refresh = false): Promise<BaseFeed | null> {
  const url = getCloudFeedUrl();
  if (!url) return null;
  const endpoint = refresh ? `${url}?refresh=1` : url;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), CLOUD_FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(endpoint, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      success?: boolean;
      data?: { updatedAt: string; sourceUrl: string; articles: CryptoNewsArticle[] };
    };
    if (!json.success || !json.data) return null;
    return {
      updatedAt: json.data.updatedAt,
      source: 'mixed',
      sourceUrl: json.data.sourceUrl,
      articles: json.data.articles,
    };
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

export async function prefetchGamingFeaturedImageMap(): Promise<void> {
  try {
    await getFeaturedImageMap();
  } catch {
    // best-effort warmup
  }
}

async function getFeaturedImageMap(): Promise<Map<string, string>> {
  if (imageMapCache && Date.now() - imageMapCache.at < IMAGE_MAP_TTL_MS) {
    return imageMapCache.map;
  }
  const map = await fetchGamingFeaturedImageMap();
  imageMapCache = { map, at: Date.now() };
  return map;
}

async function enrichWithFeaturedImages(
  articles: CryptoNewsArticle[]
): Promise<CryptoNewsArticle[]> {
  if (!articles.some((a) => !a.imageUrl)) return articles;
  try {
    const imageMap = await getFeaturedImageMap();
    return applyFeaturedImages(articles, imageMap);
  } catch {
    return articles;
  }
}

async function enrichFeedImagesInBackground(base: BaseFeed): Promise<void> {
  if (!base.articles.some((a) => !a.imageUrl)) return;

  const enrich = async () => enrichWithFeaturedImages(base.articles);

  try {
    let enriched = await enrich();
    if (enriched.some((a) => !a.imageUrl)) {
      await new Promise((r) => setTimeout(r, 1200));
      enriched = await enrich();
    }
    memoryCache = {
      base: { ...base, articles: enriched },
      at: Date.now(),
    };
    persistToStorage(memoryCache.base);
    preloadNftsArticleImages(enriched);
    emitCacheUpdate();
  } catch {
    // keep feed without extra images
  }
}

async function ensureFeedImages(base: BaseFeed): Promise<BaseFeed> {
  if (!base.articles.some((a) => !a.imageUrl)) return base;
  try {
    const enriched = await enrichWithFeaturedImages(base.articles);
    return { ...base, articles: enriched };
  } catch {
    return base;
  }
}

async function fetchRssXml(url: string, proxyPath?: string): Promise<string> {
  if (proxyPath) {
    const proxied = await fetch(proxyPath, { headers: { Accept: 'application/xml' } }).catch(
      () => null
    );
    if (proxied?.ok) return proxied.text();
  }
  const res = await fetch(url, { headers: { Accept: 'application/xml' } });
  if (!res.ok) throw new Error(`RSS failed (${res.status})`);
  return res.text();
}

async function fetchRssDirect(): Promise<BaseFeed> {
  const batches = await Promise.allSettled(
    NFTS_RSS_SOURCES.map(async (source) => {
      const proxyPath = source.key === 'cryptogames' ? '/api/gaming-rss' : undefined;
      const xml = await fetchRssXml(source.url, proxyPath);
      return parseNftsRssXml(xml, source);
    })
  );

  const merged: CryptoNewsArticle[] = [];
  for (const batch of batches) {
    if (batch.status === 'fulfilled') merged.push(...batch.value);
  }

  const articles = mergeNftsRssArticles(merged, NFTS_FEED_MAX_ARTICLES);
  const base: BaseFeed = {
    updatedAt: new Date().toISOString(),
    source: 'mixed',
    sourceUrl: NFTS_RSS_SOURCES.map((s) => s.url).join(','),
    articles,
  };
  void enrichFeedImagesInBackground(base);
  return base;
}

/** Parser CryptoGames RSS — compat dev proxy. */
export function parseGamingRss(xml: string): CryptoNewsArticle[] {
  return parseNftsRssXml(xml, NFTS_RSS_SOURCES[0]!);
}

export function mergeNftsFeed(base: NftsNewsFeed, language: string): NftsNewsFeed {
  const locale = resolveNftsSiteLocale(language);
  const gameArticles = [
    {
      ...getMcmAllianceArticle(locale),
      author: locale === 'ru' ? 'Редакция NFTS' : 'NFTS Editorial',
    },
    { ...getMcmEditorialArticle(locale), editorial: true },
  ];
  const editorialSlugs = new Set([
    ...gameArticles.map((a) => a.slug),
    MCM_ALLIANCE_SLUG,
    MCM_EDITORIAL_SLUG,
  ]);
  const rest = base.articles.filter((a) => !editorialSlugs.has(a.slug));
  return {
    ...base,
    source: 'mixed',
    articles: [...rest, ...gameArticles],
  };
}

function isCacheFresh(): boolean {
  return Boolean(memoryCache && Date.now() - memoryCache.at < CACHE_TTL_MS);
}

async function fetchBaseFeed(refresh = false, force = false): Promise<BaseFeed> {
  if (!force && isCacheFresh()) {
    return memoryCache!.base;
  }

  if (!force && inflightBase) {
    return inflightBase;
  }

  inflightBase = (async () => {
    let fromCloud = await resolveCloudFeed(refresh);
    if (fromCloud?.articles.some((a) => !a.imageUrl)) {
      fromCloud = await ensureFeedImages(fromCloud);
    }
    const base = fromCloud ?? (await fetchRssDirect());
    memoryCache = { base, at: Date.now() };
    persistToStorage(base);
    preloadNftsArticleImages(base.articles);
    emitCacheUpdate();
    void enrichFeedImagesInBackground(base);
    return base;
  })();

  try {
    return await inflightBase;
  } finally {
    inflightBase = null;
  }
}

export function preloadNftsArticleImages(articles: CryptoNewsArticle[], limit = 14): void {
  if (typeof window === 'undefined') return;
  for (const article of articles.slice(0, limit)) {
    if (!article.imageUrl) continue;
    const img = new Image();
    img.decoding = 'async';
    img.src = article.imageUrl;
  }
}

export async function fetchNftsNewsFeed(options?: {
  refresh?: boolean;
  force?: boolean;
  language?: string;
}): Promise<NftsNewsFeed> {
  const force = options?.force ?? false;
  const refresh = options?.refresh ?? false;
  const language = resolveNftsSiteLocale(options?.language ?? 'en');

  if (!force && !refresh && isCacheFresh() && memoryCache) {
    return mergeNftsFeed(toFeed(memoryCache.base), language);
  }

  const base = await fetchBaseFeed(refresh, force);
  return mergeNftsFeed(toFeed(base), language);
}

export function prefetchNftsNewsFeed(): Promise<void> {
  if (prefetchPromise) return prefetchPromise;

  prefetchPromise = (async () => {
    void prefetchGamingFeaturedImageMap();
    const locale = getNftsSiteLocale();
    const feed = await fetchNftsNewsFeed({ language: locale });
    preloadNftsArticleImages(feed.articles);
  })().catch(() => {});

  return prefetchPromise;
}

export function findNftsArticleBySlug(
  feed: NftsNewsFeed,
  slug: string,
  language: string
): CryptoNewsArticle | undefined {
  const found = feed.articles.find((a) => a.slug === slug);
  if (found) return found;
  const locale = resolveNftsSiteLocale(language);
  if (isMcmAllianceSlug(slug)) return getMcmAllianceArticle(locale);
  if (isMcmEditorialSlug(slug)) return getMcmEditorialArticle(locale);
  return undefined;
}

if (typeof window !== 'undefined') {
  hydrateFromStorage();
  kickEarlyCloudFetch();
  const cachedArticles = (memoryCache as { base: BaseFeed; at: number } | null)?.base.articles;
  if (cachedArticles) {
    preloadNftsArticleImages(cachedArticles);
  }
}
