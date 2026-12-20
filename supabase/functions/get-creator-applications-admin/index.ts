/// <reference lib="deno.ns" />
// getCreatorApplicationsAdmin — lista solicitudes de creadores (admin).
// Equivalente a la Cloud Function getCreatorApplicationsAdmin de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { requireAdmin } from '../_shared/admin.ts';
import { query } from '../_shared/db.ts';

interface CreatorApplicationDoc {
  email: string;
  telegram: string;
  youtubeChannel?: string;
  tiktokChannel?: string;
  pitch: string;
  locale: string;
  status: string;
  createdAt: number;
  updatedAt: number;
  [key: string]: unknown;
}

function mapApplication(id: string, data: CreatorApplicationDoc) {
  return {
    id,
    email: data.email,
    telegram: data.telegram,
    youtubeChannel: data.youtubeChannel ?? '',
    tiktokChannel: data.tiktokChannel ?? '',
    pitch: data.pitch,
    locale: data.locale ?? 'es',
    status: data.status ?? 'pending',
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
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

    const url = new URL(req.url);
    const limit = Math.min(200, Math.max(10, Number(url.searchParams.get('limit') ?? 100)));

    try {
      const rows = await query<{ id: string; data: CreatorApplicationDoc }>(
        "SELECT id, data FROM public.creator_applications ORDER BY (data->>'createdAt')::bigint DESC LIMIT $1",
        [limit]
      );
      const applications = rows.map((r) => mapApplication(String(r.id), r.data));
      const pendingCount = applications.filter((item) => item.status === 'pending').length;

      return new Response(
        JSON.stringify({ success: true, data: { applications, total: applications.length, pendingCount } }),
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