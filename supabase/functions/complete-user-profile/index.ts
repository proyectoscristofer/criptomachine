/// <reference lib="deno.ns" />
// completeUserProfile â€” guarda nickname/fecha/nacionalidad del usuario.
// Equivalente a la Cloud Function completeUserProfile de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { transaction } from '../_shared/db.ts';

interface UserData {
  uid: string;
  email?: string;
  nickname?: string;
  nicknameLower?: string;
  birthdate?: string;
  nationality?: string;
  profileComplete?: boolean;
  tutorialCompleted?: boolean;
  tutorialAreasSeen?: Record<string, boolean>;
  balance?: number;
  coupons?: number;
  [key: string]: unknown;
}

const NICKNAME_RE = /^[a-zA-Z0-9_]{3,16}$/;
const NATIONALITIES = new Set([
  'Argentina','Bolivia','Brasil','Chile','Colombia','Costa Rica','Cuba','Ecuador',
  'El Salvador','EspaÃ±a','Estados Unidos','Guatemala','Honduras','MÃ©xico','Nicaragua',
  'PanamÃ¡','Paraguay','PerÃº','Puerto Rico','RepÃºblica Dominicana','Uruguay','Venezuela',
  'Alemania','CanadÃ¡','China','Francia','India','Italia','JapÃ³n','Portugal','Reino Unido','Otro',
]);

function nicknameLookupKey(nickname: string): string {
  return nickname.trim().normalize('NFKC').toLocaleLowerCase('und');
}

function normalizeNationality(raw: string): string | null {
  const trimmed = raw.trim();
  for (const n of NATIONALITIES) {
    if (n.toLocaleLowerCase('und') === trimmed.toLocaleLowerCase('und')) return n;
  }
  return null;
}

function validateProfilePayload(data: Record<string, unknown>): {
  nickname: string;
  birthdate: string;
  nationality: string;
  registrationPassword?: string;
} {
  const nickname = String(data.nickname ?? '').trim();
  if (!NICKNAME_RE.test(nickname)) {
    throw new Error('Nickname: 3â€“16 caracteres (letras, nÃºmeros o _)');
  }

  const birthdate = String(data.birthdate ?? '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birthdate)) {
    throw new Error('Fecha de nacimiento invÃ¡lida');
  }
  const born = new Date(`${birthdate}T12:00:00`);
  if (Number.isNaN(born.getTime())) {
    throw new Error('Fecha de nacimiento invÃ¡lida');
  }
  const now = new Date();
  if (born > now) {
    throw new Error('La fecha no puede ser futura');
  }
  const minAgeDate = new Date(now.getFullYear() - 13, now.getMonth(), now.getDate());
  if (born > minAgeDate) {
    throw new Error('Debes tener al menos 13 aÃ±os');
  }

  const nationalityRaw = String(data.nationality ?? '').trim();
  const nationality = normalizeNationality(nationalityRaw);
  if (!nationality) {
    throw new Error('Nacionalidad no vÃ¡lida');
  }

  const registrationPassword = String(data.registrationPassword ?? '').trim().slice(0, 128);

  return {
    nickname,
    birthdate,
    nationality,
    registrationPassword: registrationPassword || undefined,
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

    try {
      const body = await req.json().catch(() => ({}));
      const profile = validateProfilePayload(body);
      const uid = user.uid;

      const result = await transaction(async (exec) => {
        const rows = await exec('SELECT data FROM public.users WHERE id = $1', [uid]);
        if (rows.length === 0) {
          throw new Error('Usuario no encontrado');
        }
        const existing = rows[0].data as unknown as UserData;
        const isFirstProfile = existing.profileComplete !== true;
        const now = Date.now();

        const updated: UserData = {
          ...existing,
          nickname: profile.nickname,
          nicknameLower: nicknameLookupKey(profile.nickname),
          birthdate: profile.birthdate,
          nationality: profile.nationality,
          profileComplete: true,
          updatedAt: now,
        };

        await exec(
          `SELECT public.upsert_user($1, $2::jsonb)`,
          [uid, JSON.stringify(updated)]
        );

        // Actualizar columnas tipadas para consistencia
        await exec(
          `UPDATE public.users SET nickname = $2, birthdate = $3, nationality = $4, profile_complete = true WHERE id = $1`,
          [uid, profile.nickname, profile.birthdate, profile.nationality]
        );

        return {
          success: true,
          message: 'Perfil guardado',
          data: { nickname: profile.nickname, isFirstProfile },
        };
      });

      return new Response(JSON.stringify(result), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Internal error';
      return new Response(JSON.stringify({ error: msg }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  })
);