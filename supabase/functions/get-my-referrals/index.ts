/// <reference lib="deno.ns" />
// getMyReferrals — devuelve los referidos del usuario.
// Equivalente a la Cloud Function getMyReferrals de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { query } from '../_shared/db.ts';

interface ReferralRelationDoc {
  referrerId: string;
  referredUid: string;
  referredNickname?: string;
  pendingMcm: number;
  totalAccruedMcm: number;
  linkedAt: number;
  expiresAt: number;
  [key: string]: unknown;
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
      const rows = await query<{ data: ReferralRelationDoc }>(
        "SELECT data FROM public.referral_relations WHERE data->>'referrerId' = $1 ORDER BY data->>'linkedAt' DESC",
        [user.uid]
      );
      const referrals = rows.map((r) => r.data);

      return new Response(JSON.stringify({ success: true, data: { referrals } }), {
        status: 200, headers: { 'Content-Type': 'application/json' },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error interno';
      return new Response(JSON.stringify({ error: msg }), {
        status: 500, headers: { 'Content-Type': 'application/json' },
      });
    }
  })
);
