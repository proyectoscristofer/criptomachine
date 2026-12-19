/// <reference lib="deno.ns" />
// syncCryptoNewsFeed — cron que actualiza el feed de noticias desde RSS.
// Equivalente a la Cloud Function syncCryptoNewsFeed (onSchedule) de Firebase.

import { withCors } from '../_shared/auth.ts';
import { setDoc } from '../_shared/db.ts';

const BITS_MEDIA_RSS_URL = 'https://www.bits.media/rss2/';
const FETCH_TIMEOUT_MS = 20_000;

const DEFAULT_TICKERS = [
  { symbol: 'BTC/RUB', price: 5_143_802, change: 1.8 },
  { symbol: 'BTC', price: 66_863, change: 1.8 },
  { symbol: 'ETH', price: 2485, change: 1.2 },
];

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

function parseRss(xml: string): Array<Record<string, unknown>> {
  const items: Array<Record<string, unknown>> = [];
  const itemRe = /<item>([\s\S]*?)<\/item>/gi;
  let m: RegExpExecArray | null;
  while ((m = itemRe.exec(xml)) !== null) {
    const block = m[1]!;
    const title = getTag(block, 'title');
    const link = getTag(block, 'link');
    const description = getTag(block, 'description');
    const pubDate = getTag(block, 'pubDate');
    if (!title || !link) continue;
    items.push({
      id: `bits-${items.length}-${Date.now()}`,
      slug: title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 80),
      title,
      excerpt: description.slice(0, 200),
      body: description,
      category: 'markets',
      sentiment: 'neutral',
      publishedAt: pubDate,
      sourceUrl: link,
      live: true,
    });
  }
  return items.slice(0, 30);
}

Deno.serve(
  withCors(async (req) => {
    if (req.method !== 'POST' && req.method !== 'GET') {
      return new Response('Method not allowed', { status: 405 });
    }

    const authHeader = req.headers.get('authorization') ?? '';
    const cronSecret = Deno.env.get('CRON_SECRET') ?? '';
    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return new Response('Unauthorized', { status: 401 });
    }

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
      const res = await fetch(BITS_MEDIA_RSS_URL, { signal: controller.signal });
      clearTimeout(timeout);

      if (!res.ok) {
        throw new Error(`RSS fetch failed: ${res.status}`);
      }
      const xml = await res.text();
      const articles = parseRss(xml);

      const feed = {
        updatedAt: new Date().toISOString(),
        source: 'bitsmedia',
        sourceUrl: BITS_MEDIA_RSS_URL,
        articles,
        tickers: DEFAULT_TICKERS,
      };

      await setDoc('public.config', 'newsFeed', feed);

      return new Response(
        JSON.stringify({ success: true, data: { articles: articles.length } }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Internal error';
      return new Response(JSON.stringify({ error: msg }), {
        status: 500, headers: { 'Content-Type': 'application/json' },
      });
    }
  })
);
