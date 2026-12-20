/// <reference lib="deno.ns" />
// getBugReportsAdmin — lista reportes de bugs (admin).
// Equivalente a la Cloud Function getBugReportsAdmin de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { requireAdmin } from '../_shared/admin.ts';
import { query } from '../_shared/db.ts';

interface BugReportDoc {
  description: string;
  telegram?: string;
  email?: string;
  locale: string;
  page: string;
  userAgent: string;
  source: string;
  status: string;
  createdAt: number;
  updatedAt: number;
  [key: string]: unknown;
}

function mapBugReport(id: string, data: BugReportDoc) {
  return {
    id,
    description: data.description,
    telegram: data.telegram?.trim() || data.email?.trim() || '',
    locale: data.locale ?? 'es',
    page: data.page ?? 'login',
    userAgent: data.userAgent ?? '',
    source: data.source ?? 'login',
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
      const rows = await query<{ id: string; data: BugReportDoc }>(
        "SELECT id, data FROM public.bug_reports ORDER BY (data->>'createdAt')::bigint DESC LIMIT $1",
        [limit]
      );
      const reports = rows.map((r) => mapBugReport(String(r.id), r.data));
      const pendingCount = reports.filter((item) => item.status === 'pending').length;

      return new Response(
        JSON.stringify({ success: true, data: { reports, total: reports.length, pendingCount } }),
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