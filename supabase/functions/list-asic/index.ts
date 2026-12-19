/// <reference lib="deno.ns" />
// listAsicForSale — publica una máquina en el marketplace.
// Equivalente a la Cloud Function listAsicForSale de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { transaction } from '../_shared/db.ts';

interface FarmDoc {
  uid: string;
  asics: Array<Record<string, unknown> & { id: string }>;
  [key: string]: unknown;
}

interface ListingDoc {
  id: string;
  sellerId: string;
  sellerEmail: string;
  asic: Record<string, unknown>;
  askingPrice: number;
  suggestedPrice: number;
  listedAt: number;
}

function suggestMarketplacePrice(asic: Record<string, unknown>): number {
  const production = Number(asic.production ?? 0);
  const energyCost = Number(asic.energyCost ?? 0);
  const net = production - energyCost;
  return Math.round(net * 30 * 100) / 100; // ~30 días de ganancia neta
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
    const asicId = String(body.asicId ?? '');
    const askingPrice = Number(body.askingPrice);

    if (!asicId) {
      return new Response(JSON.stringify({ error: 'ASIC ID required' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }
    if (!Number.isFinite(askingPrice) || askingPrice <= 0) {
      return new Response(JSON.stringify({ error: 'Indica un precio válido' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }

    const sellerEmail = user.email ?? '';

    try {
      const result = await transaction(async (exec) => {
        const farmRows = await exec('SELECT data FROM public.farms WHERE id = $1', [user.uid]);
        if (farmRows.length === 0) throw new Error('Granja no encontrada');
        const farm = farmRows[0].data as unknown as FarmDoc;

        const asic = farm.asics.find((a) => a.id === asicId);
        if (!asic) throw new Error('Máquina no encontrada');

        // Verificar que no esté ya listada
        const listedRows = await exec(
          "SELECT data FROM public.marketplace_listings WHERE data->>'sellerId' = $1",
          [user.uid]
        );
        const alreadyListed = listedRows.some((r) => {
          const l = r.data as unknown as ListingDoc;
          return l.asic.id === asicId;
        });
        if (alreadyListed) {
          throw new Error('Esta máquina ya está en venta');
        }

        const listing: ListingDoc = {
          id: crypto.randomUUID(),
          sellerId: user.uid,
          sellerEmail,
          asic,
          askingPrice,
          suggestedPrice: suggestMarketplacePrice(asic),
          listedAt: Date.now(),
        };

        await exec(
          `INSERT INTO public.marketplace_listings (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [listing.id, JSON.stringify(listing)]
        );

        return { success: true, message: 'Máquina listada', data: { listingId: listing.id } };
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
