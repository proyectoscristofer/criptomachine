/// <reference lib="deno.ns" />
// updateBugReportStatus — actualiza el estado de un bug report (admin).
// Equivalente a la Cloud Function updateBugReportStatus de Firebase.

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
    if (req.method !== 'POST') {
      return new Response('Method not allowed', { status: 405 });
    }

    const userOrRes = requireUser(req);
    if (userOrRes instanceof Response) return userOrRes;
    const user = userOrRes as AuthUser;

    const adminOrRes = await requireAdmin(user);
    if (adminOrRes instanceof Response) return adminOrRes;

    const body = await req.json().catch(() => ({}));
    const reportId = String(body.reportId ?? '').trim();
    const status = String(body.status ?? '').trim();
    const allowed = ['pending', 'reviewed', 'resolved', 'dismissed'];

    if (!reportId) {
      return new Response(JSON.stringify({ error: 'Report id required' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }
    if (!allowed.includes(status)) {
      return new Response(JSON.stringify({ error: 'Invalid status' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }

    try {
      const rows = await query<{ id: string; data: BugReportDoc }>(
        'SELECT id, data FROM public.bug_reports WHERE id = $1',
        [reportId]
      );
      if (rows.length === 0) {
        return new Response(JSON.stringify({ error: 'Report not found' }), {
          status: 404, headers: { 'Content-Type': 'application/json' },
        });
      }

      const data = rows[0].data;
      const now = Date.now();
      const updated = { ...data, status, updatedAt: now };
      await query(
        `INSERT INTO public.bug_reports (id, data) VALUES ($1, $2::jsonb)
         ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
        [reportId, JSON.stringify(updated)]
      );

      return new Response(
        JSON.stringify({ success: true, data: mapBugReport(reportId, updated) }),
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