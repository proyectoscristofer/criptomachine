/// <reference lib="deno.ns" />
// getNftsNews — devuelve el feed de noticias NFT.
// Equivalente a la Cloud Function getNftsNews de Firebase.

import { withCors } from '../_shared/auth.ts';
import { getDoc } from '../_shared/db.ts';

interface StoredFeed {
  updatedAt: string;
  articles: Array<Record<string, unknown>>;
}

Deno.serve(
  withCors(async (req) => {
    if (req.method !== 'GET' && req.method !== 'POST') {
      return new Response('Method not allowed', { status: 405 });
    }

    try {
      const feed = await getDoc<StoredFeed>('public.config', 'nftsNewsFeed');
      if (!feed) {
        return new Response(JSON.stringify({ success: true, data: { articles: [] } }), {
          status: 200, headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(
        JSON.stringify({ success: true, data: { articles: feed.articles ?? [] } }),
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
