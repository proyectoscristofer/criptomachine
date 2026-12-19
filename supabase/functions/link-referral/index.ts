/// <reference lib="deno.ns" />
// linkReferralNickname — vincula un referido por nickname.
// Equivalente a la Cloud Function linkReferralNickname de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { transaction } from '../_shared/db.ts';

const NICKNAME_RE = /^[a-zA-Z0-9_]{3,16}$/;

function normalizeReferralNickname(code: string): string | null {
  const trimmed = code.trim();
  return NICKNAME_RE.test(trimmed) ? trimmed : null;
}

interface UserDoc {
  uid: string;
  nickname?: string;
  nicknameLower?: string;
  referrerId?: string;
  referralLinkedAt?: number;
  [key: string]: unknown;
}

Deno.serve(
  withCors(async (req) => {
    if (req.method !== 'POST') {
      return new Response('Method not allowed', { status: 405 });
    }

    const userOrRes = requireUser(req);
    if (userOrRes instanceof Response) return userOrRes;
    const user = userOrRes as AuthUser;

    const body = await req.json().catch(() => ({}));
    const referralCode = String(body.referralCode ?? '').trim();

    const referrerNickname = normalizeReferralNickname(referralCode);
    if (!referrerNickname) {
      return new Response(JSON.stringify({ error: 'Código de referido inválido.' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }

    try {
      const result = await transaction(async (exec) => {
        const userRows = await exec('SELECT data FROM public.users WHERE id = $1', [user.uid]);
        if (userRows.length === 0) throw new Error('Usuario no encontrado');
        const userData = userRows[0].data as unknown as UserDoc;

        if (userData.referrerId) {
          return { success: true, message: 'Ya tienes un referido vinculado', data: { alreadyLinked: true } };
        }
        if (userData.nickname === referrerNickname) {
          throw new Error('No puedes ser tu propio referido');
        }

        const refRows = await exec(
          "SELECT id, data FROM public.users WHERE data->>'nickname' = $1 LIMIT 1",
          [referrerNickname]
        );
        if (refRows.length === 0) {
          throw new Error('Referido no encontrado');
        }
        const referrerId = String(refRows[0].id);
        if (referrerId === user.uid) {
          throw new Error('No puedes ser tu propio referido');
        }

        await exec(
          `INSERT INTO public.users (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [user.uid, JSON.stringify({
            ...userData,
            referrerId,
            referralLinkedAt: Date.now(),
            updatedAt: Date.now(),
          })]
        );

        return {
          success: true,
          message: 'Referido vinculado',
          data: { alreadyLinked: false, referrerId },
        };
      });

      return new Response(JSON.stringify(result), {
        status: 200, headers: { 'Content-Type': 'application/json' },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error interno';
      return new Response(JSON.stringify({ error: msg }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }
  })
);
