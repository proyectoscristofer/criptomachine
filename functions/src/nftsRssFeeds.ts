import { logger } from 'firebase-functions/v2';
import { getImageFromRssItemBlock } from './gamingFeedImages';

export interface NftsRssSource {
  key: string;
  url: string;
  slugPrefix: string;
  topicFilter?: RegExp;
}

export const NFTS_RSS_SOURCES: NftsRssSource[] = [
  {
    key: 'cryptogames',
    url: 'https://cryptogames.gg/category/crypto-games/news/feed/',
    slugPrefix: '',
  },
  {
    key: 'blockchaingamer',
    url: 'https://blockchaingamer.biz/feed/',
    slugPrefix: 'bg-',
  },
  {
    key: 'nftplazas',
    url: 'https://nftplazas.com/feed/',
    slugPrefix: 'nft-',
  },
  {
    key: 'decrypt',
    url: 'https://decrypt.co/feed',
    slugPrefix: 'dc-',
    topicFilter:
      /\b(game|gaming|gamefi|nft|play[- ]?to[- ]?earn|p2e|metaverse|web3|collectible|esport|virtual world|roblox|fortnite|xbox|playstation|nintendo|steam|epic games)\b/i,
  },
];

export const NFTS_FEED_MAX_ARTICLES = 48;

const FETCH_TIMEOUT_MS = 20_000;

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

function slugFromUrl(url: string, prefix: string): string {
  try {
    const path = new URL(url).pathname.replace(/\/$/, '');
    const base = path.split('/').filter(Boolean).pop() ?? 'article';
    return prefix ? `${prefix}${base}` : base;
  } catch {
    return prefix ? `${prefix}article` : 'article';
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

function inferSentiment(title: string): 'positive' | 'negative' | 'neutral' {
  const t = title.toLowerCase();
  if (/\b(launch|launches|surge|record|partnership|raise|wins)\b/.test(t)) {
    return 'positive';
  }
  if (/\b(shutdown|hack|scam|ban|collapse|loses|ends development)\b/.test(t)) {
    return 'negative';
  }
  return 'neutral';
}

function parseRssXml(xml: string, source: NftsRssSource): NftsRssArticle[] {
  const items = xml.split(/<item\b/i).slice(1);
  const articles: NftsRssArticle[] = [];

  for (const chunk of items) {
    const block = `<item${chunk}`;
    const title = getTag(block, 'title');
    const link = getTag(block, 'link').split('#')[0]!;
    if (!title || !link) continue;

    const description = htmlToText(getTag(block, 'description'));
    const contentEncoded = htmlToText(getTag(block, 'content:encoded'));
    const body = contentEncoded || description;
    const excerpt = description.slice(0, 320) || body.slice(0, 320);

    if (source.topicFilter && !source.topicFilter.test(`${title} ${excerpt}`)) {
      continue;
    }

    articles.push({
      id: `${source.key}:${getTag(block, 'guid') || link}`,
      slug: slugFromUrl(link, source.slugPrefix),
      title,
      excerpt,
      body: body || excerpt,
      category: 'gaming',
      sentiment: inferSentiment(title),
      publishedAt: new Date(Date.parse(getTag(block, 'pubDate')) || Date.now()).toISOString(),
      sourceUrl: link,
      imageUrl: getImageFromRssItemBlock(block, getTag),
      author: getTag(block, 'dc:creator') || undefined,
      sourceKey: source.key,
    });
  }

  return articles;
}

async function fetchRssXml(url: string): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'MCM-NftsNewsSync/1.0 (+https://polkan-news.web.app)',
        Accept: 'application/rss+xml, application/xml, text/xml',
      },
    });
    if (!res.ok) throw new Error(`RSS HTTP ${res.status}`);
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

export function mergeNftsRssArticles(articles: NftsRssArticle[]): NftsRssArticle[] {
  const seen = new Set<string>();
  const unique: NftsRssArticle[] = [];

  for (const article of articles.sort(
    (a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt)
  )) {
    const key = article.sourceUrl.replace(/\/$/, '').toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(article);
  }

  return unique.slice(0, NFTS_FEED_MAX_ARTICLES);
}

export async function fetchAllNftsRssArticles(): Promise<NftsRssArticle[]> {
  const batches = await Promise.allSettled(
    NFTS_RSS_SOURCES.map(async (source) => {
      const xml = await fetchRssXml(source.url);
      const parsed = parseRssXml(xml, source);
      logger.info('nftsRssSource', { key: source.key, count: parsed.length });
      return parsed;
    })
  );

  const merged: NftsRssArticle[] = [];
  for (const batch of batches) {
    if (batch.status === 'fulfilled') {
      merged.push(...batch.value);
    } else {
      const msg =
        batch.reason instanceof Error ? batch.reason.message : String(batch.reason);
      logger.warn('nftsRssSource failed', { msg });
    }
  }

  return mergeNftsRssArticles(merged);
}
