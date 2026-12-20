/// <reference lib="deno.ns" />
// submitCreatorApplication — envía una solicitud de creador.
// Equivalente a la Cloud Function submitCreatorApplication de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { query } from '../_shared/db.ts';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/i;
const MIN_PITCH = 20;
const MAX_PITCH = 2000;
const MAX_CHANNEL = 200;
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

  const email = trim(data.email, 120).toLowerCase();
  const telegram = trim(data.telegram, MAX_TELEGRAM);
  const youtubeChannel = trim(data.youtubeChannel, MAX_CHANNEL);
  const tiktokChannel = trim(data.tiktokChannel, MAX_CHANNEL);
  const pitch = trim(data.pitch, MAX_PITCH);
  const locale = trim(data.locale, 8).toLowerCase() || 'es';

  if (!email || !EMAIL_RE.test(email)) {
    throw new Error('Invalid email');
  }
  if (!telegram || telegram.length < 3) {
    throw new Error('Invalid telegram');
  }
  if (!youtubeChannel && !tiktokChannel) {
    throw new Error('Channel required');
  }
  if (pitch.length < MIN_PITCH) {
    throw new Error('Pitch too short');
  }

  return { email, telegram, youtubeChannel, tiktokChannel, pitch, locale };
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
      const applicationId = crypto.randomUUID();
      const doc = {
        ...payload,
        status: 'pending',
        createdAt: now,
        updatedAt: now,
      };

      await query(
        `INSERT INTO public.creator_applications (id, data) VALUES ($1, $2::jsonb)
         ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
        [applicationId, JSON.stringify(doc)]
      );

      return new Response(
        JSON.stringify({
          success: true,
          message: 'Application received',
          data: { applicationId },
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