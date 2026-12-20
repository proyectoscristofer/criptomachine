/// <reference lib="deno.ns" />
// completeTutorial â€” marca el tutorial como completado.
// Equivalente a la Cloud Function completeTutorial de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { query } from '../_shared/db.ts';

interface UserData {
  uid: string;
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

    try {
      const uid = user.uid;
      const rows = await query<{ data: UserData }>(
        'SELECT data FROM public.users WHERE id = $1',
        [uid]
      );
      if (rows.length === 0) {
        return new Response(JSON.stringify({ error: 'Usuario no encontrado' }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      const existing = rows[0].data;
      const updated: UserData = {
        ...existing,
        tutorialCompleted: true,
        updatedAt: Date.now(),
      };

      await query(
        `SELECT public.upsert_user($1, $2::jsonb)`,
        [uid, JSON.stringify(updated)]
      );
      await query(
        'UPDATE public.users SET tutorial_completed = true WHERE id = $1',
        [uid]
      );

      return new Response(JSON.stringify({ success: true, message: 'Tutorial completado' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Internal error';
      return new Response(JSON.stringify({ error: msg }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  })
);