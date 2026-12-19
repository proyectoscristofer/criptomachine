/// <reference lib="deno.ns" />
// getFarmJobsState — devuelve el estado de trabajos de la granja.
// Equivalente a la Cloud Function getFarmJobsState de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { query } from '../_shared/db.ts';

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
    if (req.method !== 'GET' && req.method !== 'POST') {
      return new Response('Method not allowed', { status: 405 });
    }

    const userOrRes = requireUser(req);
    if (userOrRes instanceof Response) return userOrRes;
    const user = userOrRes as AuthUser;

    try {
      const [incomingRows, outgoingRows, asOwnerRows, asWorkerRows] = await Promise.all([
        query<{ data: FarmJobRequest }>(
          "SELECT data FROM public.farm_job_requests WHERE data->>'workerUid' = $1 AND data->>'status' = 'pending' ORDER BY data->>'createdAt' DESC",
          [user.uid]
        ),
        query<{ data: FarmJobRequest }>(
          "SELECT data FROM public.farm_job_requests WHERE data->>'ownerUid' = $1 ORDER BY data->>'createdAt' DESC",
          [user.uid]
        ),
        query<{ data: FarmJobAssignment }>(
          "SELECT data FROM public.farm_job_assignments WHERE data->>'ownerUid' = $1 AND data->>'active' = 'true'",
          [user.uid]
        ),
        query<{ data: FarmJobAssignment }>(
          "SELECT data FROM public.farm_job_assignments WHERE data->>'workerUid' = $1 AND data->>'active' = 'true'",
          [user.uid]
        ),
      ]);

      return new Response(
        JSON.stringify({
          success: true,
          data: {
            incoming: incomingRows.map((r) => r.data),
            outgoing: outgoingRows.map((r) => r.data),
            myAssignmentAsOwner: asOwnerRows.length > 0 ? asOwnerRows[0].data : null,
            myAssignmentsAsWorker: asWorkerRows.map((r) => r.data),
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
