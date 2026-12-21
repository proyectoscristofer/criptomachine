/// <reference lib="deno.ns" />
// getMachineTransferRequestsAdmin — listar solicitudes de transferencia de máquinas (admin).
// Equivalente a la Cloud Function getMachineTransferRequestsAdmin de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { requireAdmin } from '../_shared/admin.ts';
import { query } from '../_shared/db.ts';

interface MachineTransferRequestDoc {
  senderUid: string;
  senderEmail?: string;
  recipientUid: string;
  recipientEmail?: string;
  recipientLabel?: string;
  originalAsicId: string;
  asicType: string;
  fee: number;
  asic?: {
    id: string;
    type: string;
    status: string;
    production: number;
    energyCost: number;
    level?: number;
    [key: string]: unknown;
  };
  status: string;
  createdAt: number;
  updatedAt: number;
  reviewedAt?: number | null;
  reviewedBy?: string | null;
  [key: string]: unknown;
}

function mapRequest(id: string, data: MachineTransferRequestDoc) {
  return {
    id,
    senderUid: data.senderUid,
    senderEmail: data.senderEmail ?? '',
    recipientUid: data.recipientUid,
    recipientEmail: data.recipientEmail ?? '',
    recipientLabel: data.recipientLabel ?? '',
    originalAsicId: data.originalAsicId,
    asicType: data.asicType,
    asicLevel: data.asic?.level ?? 0,
    asicStatus: data.asic?.status ?? 'active',
    fee: data.fee ?? 0,
    status: data.status ?? 'pending',
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
    reviewedAt: data.reviewedAt ?? null,
    reviewedBy: data.reviewedBy ?? null,
  };
}

Deno.serve(
  withCors(async (req) => {
    if (req.method !== 'GET' && req.method !== 'POST') {
      return new Response('Method not allowed', { status: 405 });
    }

    const userOrRes = requireUser(req);
    if (userOrRes instanceof Response) return userOrRes;
    const user = userOrRes as AuthUser;

    const adminOrRes = await requireAdmin(user);
    if (adminOrRes instanceof Response) return adminOrRes;

    let statusFilter = 'all';
    let limit = 100;
    if (req.method === 'POST') {
      const body = await req.json().catch(() => ({}));
      statusFilter = String(body.status ?? 'all');
      limit = Math.min(500, Math.max(1, Number(body.limit ?? 100)));
    } else {
      const url = new URL(req.url);
      statusFilter = url.searchParams.get('status') ?? 'all';
      limit = Math.min(500, Math.max(1, Number(url.searchParams.get('limit') ?? 100)));
    }

    try {
      let rows;
      if (statusFilter === 'all') {
        rows = await query<{ id: string; data: MachineTransferRequestDoc }>(
          "SELECT id, data FROM public.machine_transfer_requests ORDER BY (data->>'createdAt')::bigint DESC LIMIT $1",
          [limit]
        );
      } else {
        rows = await query<{ id: string; data: MachineTransferRequestDoc }>(
          "SELECT id, data FROM public.machine_transfer_requests WHERE data->>'status' = $1 ORDER BY (data->>'createdAt')::bigint DESC LIMIT $2",
          [statusFilter, limit]
        );
      }

      const requests = rows.map((r) => mapRequest(r.id, r.data));
      const pendingRows = await query<{ id: string }>(
        "SELECT id FROM public.machine_transfer_requests WHERE data->>'status' = 'pending'"
      );

      return new Response(
        JSON.stringify({
          success: true,
          data: { requests, total: requests.length, pendingCount: pendingRows.length },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Internal error';
      return new Response(JSON.stringify({ error: msg }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  })
);