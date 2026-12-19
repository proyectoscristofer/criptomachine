/// <reference lib="deno.ns" />
// createSimPlayer — crea un jugador simulado (solo admin).
// Equivalente a la Cloud Function createSimPlayer de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { requireAdmin } from '../_shared/admin.ts';
import { transaction } from '../_shared/db.ts';

const NICKNAME_RE = /^[\p{L}\p{N}_]{3,16}$/u;

interface SimPlayerDoc {
  uid: string;
  email: string;
  nickname: string;
  nicknameLower: string;
  balance: number;
  coupons: number;
  hasRecharged: boolean;
  isSim: boolean;
  gameServerId: string;
  createdAt: number;
  updatedAt: number;
}

Deno.serve(
  withCors(async (req) => {
    if (req.method !== 'POST') {
      return new Response('Method not allowed', { status: 405 });
    }

    const userOrRes = requireUser(req);
    if (userOrRes instanceof Response) return userOrRes;
    const user = userOrRes as AuthUser;

    const adminOrRes = await requireAdmin(user);
    if (adminOrRes instanceof Response) return adminOrRes;

    const body = await req.json().catch(() => ({}));
    const nickname = String(body.nickname ?? '').trim();
    const serverId = String(body.serverId ?? 'europe');

    if (!NICKNAME_RE.test(nickname)) {
      return new Response(JSON.stringify({ error: 'Nickname inválido (3-16 chars, letras/números/_)' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }

    try {
      const result = await transaction(async (exec) => {
        // Verificar que no exista
        const existing = await exec(
          "SELECT id FROM public.users WHERE data->>'nicknameLower' = $1 LIMIT 1",
          [nickname.toLowerCase()]
        );
        if (existing.length > 0) {
          throw new Error('Ya existe un jugador con ese nickname');
        }

        const now = Date.now();
        const uid = `sim-${crypto.randomUUID().slice(0, 8)}`;
        const simPlayer: SimPlayerDoc = {
          uid,
          email: `${uid}@sim.criptomachine.com`,
          nickname,
          nicknameLower: nickname.toLowerCase(),
          balance: 0,
          coupons: 0,
          hasRecharged: false,
          isSim: true,
          gameServerId: serverId,
          createdAt: now,
          updatedAt: now,
        };

        await exec(
          `INSERT INTO public.users (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [uid, JSON.stringify(simPlayer)]
        );

        return { success: true, message: 'Jugador simulado creado', data: { uid, nickname } };
      });

      return new Response(JSON.stringify(result), {
        status: 200, headers: { 'Content-Type': 'application/json' },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Internal error';
      return new Response(JSON.stringify({ error: msg }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }
  })
);
