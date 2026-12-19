/// <reference lib="deno.ns" />
// getCryptoNews — devuelve el feed de noticias crypto.
// Equivalente a la Cloud Function getCryptoNews de Firebase.

import { withCors } from '../_shared/auth.ts';
import { getDoc } from '../_shared/db.ts';

interface StoredFeed {
  updatedAt: string;
  source: string;
  sourceUrl: string;
  articles: Array<Record<string, unknown>>;
  tickers: Array<Record<string, unknown>>;
}

Deno.serve(
  withCors(async (req) => {
    if (req.method !== 'GET' && req.method !== 'POST') {
      return new Response('Method not allowed', { status: 405 });
    }

    try {
      const feed = await getDoc<StoredFeed>('public.config', 'newsFeed');
      if (!feed) {
        return new Response(JSON.stringify({ success: true, data: { articles: [], tickers: [] } }), {
          status: 200, headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(
        JSON.stringify({ success: true, data: { articles: feed.articles ?? [], tickers: feed.tickers ?? [] } }),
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
