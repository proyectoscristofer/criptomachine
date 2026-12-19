/// <reference lib="deno.ns" />
// checkAdminAccess — verifica si el usuario es admin.
// Equivalente a la Cloud Function checkAdminAccess de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { isAdmin } from '../_shared/admin.ts';

Deno.serve(
  withCors(async (req) => {
    if (req.method !== 'GET' && req.method !== 'POST') {
      return new Response('Method not allowed', { status: 405 });
    }

    const userOrRes = requireUser(req);
    if (userOrRes instanceof Response) return userOrRes;
    const user = userOrRes as AuthUser;

    const admin = await isAdmin(user);
    return new Response(JSON.stringify({ success: true, data: { isAdmin: admin } }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  })
);
