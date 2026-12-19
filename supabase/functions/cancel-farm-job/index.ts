/// <reference lib="deno.ns" />
// cancelFarmJob — cancela una solicitud o asignación de trabajo.
// Equivalente a la Cloud Function cancelFarmJob de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { transaction } from '../_shared/db.ts';

interface FarmJobRequest {
  ownerUid: string;
  workerUid: string;
  status: string;
  [key: string]: unknown;
}

interface FarmJobAssignment {
  ownerUid: string;
  workerUid: string;
  active: boolean;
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
    const requestId = String(body.requestId ?? '');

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

        if (request.ownerUid !== user.uid && request.workerUid !== user.uid) {
          throw new Error('No puedes cancelar esta solicitud');
        }

        const now = Date.now();
        await exec(
          `INSERT INTO public.farm_job_requests (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [requestId, JSON.stringify({ ...request, status: 'cancelled', updatedAt: now })]
        );

        // Si hay asignación activa, desactivarla
        const assignRows = await exec(
          "SELECT data FROM public.farm_job_assignments WHERE data->>'ownerUid' = $1 AND data->>'active' = 'true'",
          [request.ownerUid]
        );
        if (assignRows.length > 0) {
          const assignment = assignRows[0].data as unknown as FarmJobAssignment;
          await exec(
            `INSERT INTO public.farm_job_assignments (id, data) VALUES ($1, $2::jsonb)
             ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
            [request.ownerUid, JSON.stringify({ ...assignment, active: false, updatedAt: now })]
          );
        }

        return { success: true, message: 'Trabajo cancelado' };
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
