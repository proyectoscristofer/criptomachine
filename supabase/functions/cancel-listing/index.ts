/// <reference lib="deno.ns" />
// cancelMarketplaceListing — cancela un anuncio del marketplace.
// Equivalente a la Cloud Function cancelMarketplaceListing de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { transaction } from '../_shared/db.ts';

interface ListingDoc {
  id: string;
  sellerId: string;
  [key: string]: unknown;
}

Deno.serve(
  withCors(async (req) => {
    if (req.method !== 'POST') {
      return new Response('Method not allowed', { status: 405 });
    }

    const userOrRes = requireUser(req);
    if (userOrRes instanceof Response) return userOrRes;
    const user = userOrRes as AuthUser;

    const body = await req.json().catch(() => ({}));
    const listingId = String(body.listingId ?? '');

    if (!listingId) {
      return new Response(JSON.stringify({ error: 'listingId required' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }

    try {
      const result = await transaction(async (exec) => {
        const rows = await exec('SELECT data FROM public.marketplace_listings WHERE id = $1', [listingId]);
        if (rows.length === 0) throw new Error('Anuncio no encontrado');
        const listing = rows[0].data as unknown as ListingDoc;

        if (listing.sellerId !== user.uid) {
          throw new Error('No puedes cancelar un anuncio que no es tuyo');
        }

        await exec('DELETE FROM public.marketplace_listings WHERE id = $1', [listingId]);

        return { success: true, message: 'Anuncio cancelado' };
      });

      return new Response(JSON.stringify(result), {
        status: 200, headers: { 'Content-Type': 'application/json' },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error interno';
      return new Response(JSON.stringify({ error: msg }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }
  })
);
