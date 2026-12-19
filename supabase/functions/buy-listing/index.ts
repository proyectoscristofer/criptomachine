/// <reference lib="deno.ns" />
// buyMarketplaceListing — compra una máquina del marketplace.
// Equivalente a la Cloud Function buyMarketplaceListing de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { transaction } from '../_shared/db.ts';

interface UserDoc {
  uid: string;
  balance: number;
  [key: string]: unknown;
}

interface FarmDoc {
  uid: string;
  asics: Array<Record<string, unknown> & { id: string }>;
  totalProduction: number;
  totalEnergyCost: number;
  [key: string]: unknown;
}

interface ListingDoc {
  id: string;
  sellerId: string;
  sellerEmail: string;
  asic: Record<string, unknown> & { id: string; production: number; energyCost: number };
  askingPrice: number;
  [key: string]: unknown;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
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
        const listingRows = await exec('SELECT data FROM public.marketplace_listings WHERE id = $1', [listingId]);
        if (listingRows.length === 0) throw new Error('Anuncio no encontrado');
        const listing = listingRows[0].data as unknown as ListingDoc;

        if (listing.sellerId === user.uid) {
          throw new Error('No puedes comprar tu propio anuncio');
        }

        const buyerRows = await exec('SELECT data FROM public.users WHERE id = $1', [user.uid]);
        if (buyerRows.length === 0) throw new Error('Usuario no encontrado');
        const buyer = buyerRows[0].data as unknown as UserDoc;

        if ((buyer.balance ?? 0) < listing.askingPrice) {
          throw new Error('Saldo insuficiente');
        }

        const sellerRows = await exec('SELECT data FROM public.users WHERE id = $1', [listing.sellerId]);
        if (sellerRows.length === 0) throw new Error('Vendedor no encontrado');
        const seller = sellerRows[0].data as unknown as UserDoc;

        // Añadir máquina al comprador
        const buyerFarmRows = await exec('SELECT data FROM public.farms WHERE id = $1', [user.uid]);
        const buyerFarm = buyerFarmRows.length > 0
          ? (buyerFarmRows[0].data as unknown as FarmDoc)
          : { uid: user.uid, asics: [], totalProduction: 0, totalEnergyCost: 0 };
        buyerFarm.asics = [...(buyerFarm.asics ?? []), { ...listing.asic, status: 'active' }];
        buyerFarm.totalProduction = round2(
          (buyerFarm.totalProduction ?? 0) + listing.asic.production
        );
        buyerFarm.totalEnergyCost = round2(
          (buyerFarm.totalEnergyCost ?? 0) + listing.asic.energyCost
        );

        // Transferir fondos
        const buyerNewBalance = round2((buyer.balance ?? 0) - listing.askingPrice);
        const sellerNewBalance = round2((seller.balance ?? 0) + listing.askingPrice);

        await exec(
          `INSERT INTO public.users (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [user.uid, JSON.stringify({ ...buyer, balance: buyerNewBalance, updatedAt: Date.now() })]
        );
        await exec(
          `INSERT INTO public.users (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [listing.sellerId, JSON.stringify({ ...seller, balance: sellerNewBalance, updatedAt: Date.now() })]
        );
        await exec(
          `INSERT INTO public.farms (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [user.uid, JSON.stringify({ ...buyerFarm, updatedAt: Date.now() })]
        );
        await exec('DELETE FROM public.marketplace_listings WHERE id = $1', [listingId]);

        return {
          success: true,
          message: 'Máquina comprada',
          data: { asicId: listing.asic.id, newBalance: buyerNewBalance },
        };
      });

      return new Response(JSON.stringify(result), {
        status: 200, headers: { 'Content-Type': 'application/json' },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error interno';
      const status = msg.includes('no encontrado') ? 404
        : msg.includes('Saldo') ? 400 : 400;
      return new Response(JSON.stringify({ error: msg }), {
        status, headers: { 'Content-Type': 'application/json' },
      });
    }
  })
);
