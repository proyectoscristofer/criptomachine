/// <reference lib="deno.ns" />
// getPublicFarmByNickname — devuelve la granja pública de un jugador.
// Equivalente a la Cloud Function getPublicFarmByNickname de Firebase.

import { withCors } from '../_shared/auth.ts';
import { query } from '../_shared/db.ts';

interface UserDoc {
  uid: string;
  nickname?: string;
  farmExtraSlots?: number;
  metaBotEnabled?: boolean;
  [key: string]: unknown;
}

interface FarmDoc {
  uid: string;
  asics: Array<Record<string, unknown>>;
  totalProduction: number;
  totalEnergyCost: number;
  [key: string]: unknown;
}

const BASE_FARM_SLOTS = 4;

Deno.serve(
  withCors(async (req) => {
    if (req.method !== 'GET' && req.method !== 'POST') {
      return new Response('Method not allowed', { status: 405 });
    }

    const url = new URL(req.url);
    const nickname = url.searchParams.get('nickname') ?? '';

    if (!nickname) {
      return new Response(JSON.stringify({ error: 'nickname requerido' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }

    try {
      const userRows = await query<{ id: string; data: UserDoc }>(
        "SELECT id, data FROM public.users WHERE data->>'nickname' = $1 LIMIT 1",
        [nickname]
      );
      if (userRows.length === 0) {
        return new Response(JSON.stringify({ error: 'Jugador no encontrado' }), {
          status: 404, headers: { 'Content-Type': 'application/json' },
        });
      }

      const uid = String(userRows[0].id);
      const user = userRows[0].data;

      const farmRows = await query<{ data: FarmDoc }>(
        'SELECT data FROM public.farms WHERE id = $1',
        [uid]
      );
      const farm = farmRows.length > 0 ? farmRows[0].data : null;

      const asics = farm?.asics ?? [];
      const machineCount = asics.length;
      const slotCapacity = BASE_FARM_SLOTS + (user.farmExtraSlots ?? 0);

      return new Response(
        JSON.stringify({
          success: true,
          data: {
            nickname: user.nickname ?? nickname,
            farmExtraSlots: user.farmExtraSlots ?? 0,
            slotCapacity,
            machineCount,
            totalProduction: farm?.totalProduction ?? 0,
            totalEnergyCost: farm?.totalEnergyCost ?? 0,
            metaBotActive: user.metaBotEnabled === true,
            asics,
          },
        }),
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
