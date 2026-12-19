/// <reference lib="deno.ns" />
// requestFarmJob — solicita un trabajador para la granja.
// Equivalente a la Cloud Function requestFarmJob de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { transaction } from '../_shared/db.ts';

const MIN_FEE_MCM = 0.01;
const MAX_FEE_MCM = 10000;

interface UserDoc {
  uid: string;
  nickname?: string;
  [key: string]: unknown;
}

interface FarmJobRequest {
  ownerUid: string;
  workerUid: string;
  ownerNickname: string;
  workerNickname: string;
  feeMcm: number;
  status: string;
  createdAt: number;
  updatedAt: number;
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
    const workerUid = String(body.workerUid ?? '');
    const feeMcm = round2(Number(body.feeMcm));

    if (!workerUid) {
      return new Response(JSON.stringify({ error: 'workerUid required' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }
    if (!Number.isFinite(feeMcm) || feeMcm < MIN_FEE_MCM || feeMcm > MAX_FEE_MCM) {
      return new Response(
        JSON.stringify({ error: `Fee must be between ${MIN_FEE_MCM} and ${MAX_FEE_MCM} MCM` }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }
    if (workerUid === user.uid) {
      return new Response(JSON.stringify({ error: 'No puedes contratarte a ti mismo' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }

    try {
      const result = await transaction(async (exec) => {
        const ownerRows = await exec('SELECT data FROM public.users WHERE id = $1', [user.uid]);
        if (ownerRows.length === 0) throw new Error('User not found');
        const owner = ownerRows[0].data as unknown as UserDoc;

        const workerRows = await exec('SELECT data FROM public.users WHERE id = $1', [workerUid]);
        if (workerRows.length === 0) throw new Error('Trabajador no encontrado');
        const worker = workerRows[0].data as unknown as UserDoc;

        // Verificar que no haya asignación activa
        const assignRows = await exec(
          "SELECT data FROM public.farm_job_assignments WHERE data->>'ownerUid' = $1 AND data->>'active' = 'true'",
          [user.uid]
        );
        if (assignRows.length > 0) {
          throw new Error('Ya tienes un trabajador activo');
        }

        const now = Date.now();
        const request: FarmJobRequest = {
          ownerUid: user.uid,
          workerUid,
          ownerNickname: owner.nickname ?? user.email ?? user.uid,
          workerNickname: worker.nickname ?? workerUid,
          feeMcm,
          status: 'pending',
          createdAt: now,
          updatedAt: now,
        };

        const requestId = crypto.randomUUID();
        await exec(
          `INSERT INTO public.farm_job_requests (id, data) VALUES ($1, $2::jsonb)`,
          [requestId, JSON.stringify(request)]
        );

        return { success: true, message: 'Solicitud enviada', data: { requestId } };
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
