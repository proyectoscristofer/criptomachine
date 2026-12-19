/// <reference lib="deno.ns" />
// setMetaBotEnabled — activa/pausa el Meta Bot.
// Equivalente a la Cloud Function setMetaBotEnabled de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { transaction } from '../_shared/db.ts';

interface UserDoc {
  uid: string;
  metaBotExpiresAt?: number;
  metaBotEnabled?: boolean;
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
    const enabled = body.enabled !== false;

    try {
      const result = await transaction(async (exec) => {
        const userRows = await exec('SELECT data FROM public.users WHERE id = $1', [user.uid]);
        if (userRows.length === 0) throw new Error('User not found');
        const userData = userRows[0].data as unknown as UserDoc;

        if (enabled && (userData.metaBotExpiresAt ?? 0) <= Date.now()) {
          throw new Error('Meta Bot no está activo. Cómpralo primero.');
        }

        await exec(
          `INSERT INTO public.users (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [user.uid, JSON.stringify({ ...userData, metaBotEnabled: enabled, updatedAt: Date.now() })]
        );

        return { success: true, message: enabled ? 'Meta Bot activado' : 'Meta Bot pausado', data: { enabled } };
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
