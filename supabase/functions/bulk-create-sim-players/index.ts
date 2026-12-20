/// <reference lib="deno.ns" />
// bulkCreateSimPlayers — crea varios jugadores simulados (solo admin).
// Equivalente a la Cloud Function bulkCreateSimPlayers de Firebase.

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
    const nicknames: string[] = Array.isArray(body.nicknames)
      ? body.nicknames.map(String).map((s) => s.trim()).filter(Boolean)
      : [];
    const serverId = String(body.serverId ?? 'europe');

    if (nicknames.length === 0 || nicknames.length > 50) {
      return new Response(JSON.stringify({ error: 'Entre 1 y 50 nicknames requeridos' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }
    for (const nick of nicknames) {
      if (!NICKNAME_RE.test(nick)) {
        return new Response(
          JSON.stringify({ error: `Nickname inválido: ${nick} (3-16 chars, letras/números/_)` }),
          { status: 400, headers: { 'Content-Type': 'application/json' } }
        );
      }
    }

    try {
      const result = await transaction(async (exec) => {
        const now = Date.now();
        const created: Array<{ uid: string; nickname: string }> = [];

        for (const nickname of nicknames) {
          const existing = await exec(
            "SELECT id FROM public.users WHERE data->>'nicknameLower' = $1 LIMIT 1",
            [nickname.toLowerCase()]
          );
          if (existing.length > 0) continue;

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
          created.push({ uid, nickname });
        }

        return { success: true, message: `${created.length} jugadores creados`, data: { created } };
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
