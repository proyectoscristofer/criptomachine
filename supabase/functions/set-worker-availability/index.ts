/// <reference lib="deno.ns" />
// setWorkerAvailability — activa/desactiva disponibilidad como trabajador.
// Equivalente a la Cloud Function setWorkerAvailability de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { transaction } from '../_shared/db.ts';

interface UserDoc {
  uid: string;
  nickname?: string;
  nicknameLower?: string;
  gameServerId?: string;
  [key: string]: unknown;
}

interface FarmJobProfile {
  uid: string;
  availableAsWorker: boolean;
  nickname: string;
  nicknameLower: string;
  gameServerId?: string;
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

    const body = await req.json().catch(() => ({}));
    const availableAsWorker = body.availableAsWorker === true;
    const now = Date.now();

    try {
      const result = await transaction(async (exec) => {
        const userRows = await exec('SELECT data FROM public.users WHERE id = $1', [user.uid]);
        if (userRows.length === 0) throw new Error('User not found');
        const userData = userRows[0].data as unknown as UserDoc;

        // Cancelar solicitudes pendientes si se desactiva
        if (!availableAsWorker) {
          await exec(
            "UPDATE public.farm_job_requests SET data = jsonb_set(data, '{status}', '\"cancelled\"') WHERE data->>'workerUid' = $1 AND data->>'status' = 'pending'",
            [user.uid]
          );
        }

        const profile: FarmJobProfile = {
          uid: user.uid,
          availableAsWorker,
          nickname: userData.nickname ?? user.email ?? user.uid,
          nicknameLower: userData.nicknameLower ?? (userData.nickname ?? '').toLowerCase(),
          gameServerId: userData.gameServerId,
          updatedAt: now,
        };

        await exec(
          `INSERT INTO public.farm_job_requests (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [user.uid, JSON.stringify(profile)]
        );

        return { success: true, message: 'Disponibilidad actualizada', data: { availableAsWorker } };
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
