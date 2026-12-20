/// <reference lib="deno.ns" />
// registerFcmToken — guarda el token FCM del usuario.
// Equivalente a la Cloud Function registerFcmToken de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { transaction } from '../_shared/db.ts';

interface UserDoc {
  fcmTokens?: Array<{ token: string; updatedAt: number; platform?: string }>;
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
    const token = String(body.token ?? '').trim();
    if (!token || token.length < 20) {
      return new Response(JSON.stringify({ error: 'Invalid FCM token' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }

    try {
      const result = await transaction(async (exec) => {
        const rows = await exec('SELECT data FROM public.users WHERE id = $1', [user.uid]);
        if (rows.length === 0) throw new Error('Usuario no encontrado');
        const userData = rows[0].data as unknown as UserDoc;

        const now = Date.now();
        const existing = Array.isArray(userData.fcmTokens) ? userData.fcmTokens : [];
        const filtered = existing.filter((t) => t.token !== token);
        const updated: UserDoc = {
          ...userData,
          fcmTokens: [...filtered, { token, updatedAt: now, platform: 'web' }],
          updatedAt: now,
        };

        await exec(
          `SELECT public.upsert_user($1, $2::jsonb)`,
          [user.uid, JSON.stringify(updated)]
        );

        return { success: true, message: 'Token registered', data: { registered: true } };
      });

      return new Response(JSON.stringify(result), {
        status: 200, headers: { 'Content-Type': 'application/json' },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Internal error';
      return new Response(JSON.stringify({ error: msg }), {
        status: msg.includes('no encontrado') ? 404 : 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  })
);