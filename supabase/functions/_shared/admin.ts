/// <reference lib="deno.ns" />
// Helper de admin para Edge Functions.
// Valida si un usuario es admin (por email en env ADMIN_EMAILS).

import type { AuthUser } from './auth.ts';
import { getDoc } from './db.ts';

function getAdminEmails(): Set<string> {
  const raw = Deno.env.get('ADMIN_EMAILS') ?? '';
  return new Set(
    raw.split(',').map((e) => e.trim().toLowerCase()).filter(Boolean)
  );
}

function getAdminUids(): Set<string> {
  const raw = Deno.env.get('ADMIN_UIDS') ?? '';
  return new Set(raw.split(',').map((s) => s.trim()).filter(Boolean));
}

/** Verifica si el usuario es admin (env + config/admins). */
export async function isAdmin(user: AuthUser): Promise<boolean> {
  const emails = getAdminEmails();
  const uids = getAdminUids();
  const email = (user.email ?? '').trim().toLowerCase();

  if (uids.has(user.uid) || (email && emails.has(email))) {
    return true;
  }

  // Verificar config/admins en la DB
  try {
    const admins = await getDoc<{ uids?: string[]; emails?: string[] }>('public.config', 'admins');
    if (admins) {
      if ((admins.uids ?? []).includes(user.uid)) return true;
      if ((admins.emails ?? []).map((e) => e.toLowerCase()).includes(email)) return true;
    }
  } catch {
    // ignorar
  }
  return false;
}

/** Requiere admin; devuelve Response de error si no lo es. */
export async function requireAdmin(user: AuthUser): Promise<AuthUser | Response> {
  if (await isAdmin(user)) return user;
  return new Response(JSON.stringify({ error: 'Admin access required' }), {
    status: 403,
    headers: { 'Content-Type': 'application/json' },
  });
}
