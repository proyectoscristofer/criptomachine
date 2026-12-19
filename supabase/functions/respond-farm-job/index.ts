/// <reference lib="deno.ns" />
// respondFarmJobRequest — el trabajador acepta o rechaza una solicitud.
// Equivalente a la Cloud Function respondFarmJobRequest de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { transaction } from '../_shared/db.ts';

interface FarmJobRequest {
  ownerUid: string;
  workerUid: string;
  ownerNickname: string;
  workerNickname: string;
  feeMcm: number;
  status: string;
  createdAt: number;
  updatedAt: number;
  [key: string]: unknown;
}

interface FarmJobAssignment {
  ownerUid: string;
  workerUid: string;
  ownerNickname: string;
  workerNickname: string;
  feeMcm: number;
  active: boolean;
  lastRunAt: number;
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

    const body = await req.json().catch(() => ({}));
    const requestId = String(body.requestId ?? '');
    const accept = body.accept === true;

    if (!requestId) {
      return new Response(JSON.stringify({ error: 'requestId required' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }

    try {
      const result = await transaction(async (exec) => {
        const rows = await exec('SELECT data FROM public.farm_job_requests WHERE id = $1', [requestId]);
        if (rows.length === 0) throw new Error('Solicitud no encontrada');
        const request = rows[0].data as unknown as FarmJobRequest;

        if (request.workerUid !== user.uid) {
          throw new Error('No puedes responder esta solicitud');
        }
        if (request.status !== 'pending') {
          throw new Error('Esta solicitud ya fue respondida');
        }

        const now = Date.now();
        if (!accept) {
          await exec(
            `INSERT INTO public.farm_job_requests (id, data) VALUES ($1, $2::jsonb)
             ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
            [requestId, JSON.stringify({ ...request, status: 'rejected', updatedAt: now })]
          );
          return { success: true, message: 'Solicitud rechazada', data: { status: 'rejected' } };
        }

        // Aceptar: crear asignación
        const assignment: FarmJobAssignment = {
          ownerUid: request.ownerUid,
          workerUid: request.workerUid,
          ownerNickname: request.ownerNickname,
          workerNickname: request.workerNickname,
          feeMcm: request.feeMcm,
          active: true,
          lastRunAt: now,
          createdAt: now,
          updatedAt: now,
        };

        await exec(
          `INSERT INTO public.farm_job_assignments (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [request.ownerUid, JSON.stringify(assignment)]
        );
        await exec(
          `INSERT INTO public.farm_job_requests (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [requestId, JSON.stringify({ ...request, status: 'accepted', updatedAt: now })]
        );

        return { success: true, message: 'Solicitud aceptada', data: { status: 'accepted' } };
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
