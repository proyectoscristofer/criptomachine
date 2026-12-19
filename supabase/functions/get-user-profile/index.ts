// getUserProfile — devuelve el perfil del usuario autenticado.
// Equivalente a leer users/{uid} en Firestore.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { getDoc } from '../_shared/db.ts';

interface UserProfile {
  uid: string;
  email: string;
  balance: number;
  coupons: number;
  hasRecharged: boolean;
  nickname?: string;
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

    const profile = await getDoc<UserProfile>('public.users', user.uid);
    if (!profile) {
      return new Response(JSON.stringify({ error: 'User not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ data: profile }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  })
);
