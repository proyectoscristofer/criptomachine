/// <reference lib="deno.ns" />
// submitBugReport — envía un reporte de bug.
// Equivalente a la Cloud Function submitBugReport de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { query } from '../_shared/db.ts';

const MIN_DESCRIPTION = 10;
const MAX_DESCRIPTION = 2000;
const MAX_TELEGRAM = 64;

function trim(value: unknown, max: number): string {
  return String(value ?? '')
    .trim()
    .slice(0, max);
}

function validatePayload(data: Record<string, unknown>) {
  if (String(data.website ?? '').trim()) {
    throw new Error('Invalid submission');
  }

  const description = trim(data.description, MAX_DESCRIPTION);
  const telegram = trim(data.telegram ?? data.email, MAX_TELEGRAM);
  const locale = trim(data.locale, 8).toLowerCase() || 'es';
  const page = trim(data.page, 64) || 'login';
  const userAgent = trim(data.userAgent, 512);

  if (description.length < MIN_DESCRIPTION) {
    throw new Error('Description too short');
  }

  return { description, telegram, locale, page, userAgent };
}

Deno.serve(
  withCors(async (req) => {
    if (req.method !== 'POST') {
      return new Response('Method not allowed', { status: 405 });
    }

    const userOrRes = requireUser(req);
    if (userOrRes instanceof Response) return userOrRes;
    const user = userOrRes as AuthUser;
    void user;

    const body = await req.json().catch(() => ({}));

    try {
      const payload = validatePayload(body);
      const now = Date.now();
      const reportId = crypto.randomUUID();
      const doc = {
        ...payload,
        status: 'pending',
        source: 'login',
        createdAt: now,
        updatedAt: now,
      };

      await query(
        `INSERT INTO public.bug_reports (id, data) VALUES ($1, $2::jsonb)
         ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
        [reportId, JSON.stringify(doc)]
      );

      return new Response(
        JSON.stringify({
          success: true,
          message: 'Bug report received',
          data: { reportId },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Internal error';
      return new Response(JSON.stringify({ error: msg }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }
  })
);