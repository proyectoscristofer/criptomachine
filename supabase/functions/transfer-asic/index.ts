/// <reference lib="deno.ns" />
// transferAsic — transfiere una máquina a otro usuario (aprobación admin).
// Equivalente a la Cloud Function transferAsic de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { transaction } from '../_shared/db.ts';
import { MACHINE_CONFIGS, round2, recalcFarmTotalsFromAsics } from '../_shared/economy.ts';

const TRANSFER_FEE_RATE = 0.1;
const BASE_FARM_SLOTS = 4;
const MAX_FARM_SLOTS = 20;
const TRANSFER_NICKNAME_RE = /^[a-zA-Z0-9_]{3,16}$/;

interface UserDoc {
  uid: string;
  email: string;
  balance: number;
  farmExtraSlots?: number;
  [key: string]: unknown;
}

interface AsicDoc {
  id: string;
  type: string;
  level: number;
  status: string;
  production: number;
  energyCost: number;
  disasterPaused?: boolean;
  boughtAt?: number;
  [key: string]: unknown;
}

interface FarmDoc {
  uid: string;
  asics: AsicDoc[];
  totalProduction: number;
  totalEnergyCost: number;
  [key: string]: unknown;
}

function transferFeeForType(type: string): number {
  const cfg = MACHINE_CONFIGS[type];
  if (!cfg) return 0;
  return round2(cfg.price * TRANSFER_FEE_RATE);
}

async function resolveTransferRecipient(
  exec: (sql: string, params?: unknown[]) => Promise<Array<Record<string, unknown>>>,
  input: string
): Promise<{ uid: string; email: string; label: string }> {
  const trimmed = input.trim();
  if (!trimmed) {
    throw new Error('Indica un correo o nickname válido del destinatario');
  }

  let rows: Array<Record<string, unknown>>;
  if (trimmed.includes('@')) {
    const email = trimmed.toLowerCase();
    rows = await exec(
      "SELECT id, data FROM public.users WHERE data->>'email' = $1 LIMIT 1",
      [email]
    );
    if (rows.length === 0) {
      throw new Error('No hay ninguna cuenta con ese correo o nickname');
    }
    return {
      uid: String(rows[0].id),
      email: String((rows[0].data as unknown as UserDoc).email ?? email),
      label: email,
    };
  }

  if (!TRANSFER_NICKNAME_RE.test(trimmed)) {
    throw new Error('Indica un correo o nickname válido del destinatario');
  }

  rows = await exec(
    "SELECT id, data FROM public.users WHERE data->>'nickname' = $1 LIMIT 1",
    [trimmed]
  );
  if (rows.length === 0) {
    throw new Error('No hay ninguna cuenta con ese correo o nickname');
  }
  const data = rows[0].data as unknown as UserDoc;
  return {
    uid: String(rows[0].id),
    email: String(data.email ?? ''),
    label: String(data.nickname ?? trimmed),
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

    const body = await req.json().catch(() => ({}));
    const asicId = String(body.asicId ?? '');
    const recipientInput = String(body.recipientEmail ?? body.recipient ?? '').trim();

    if (!asicId || !recipientInput) {
      return new Response(JSON.stringify({ error: 'asicId y destinatario son obligatorios' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }

    try {
      const result = await transaction(async (exec) => {
        const senderEmail = (user.email ?? '').trim().toLowerCase();
        const recipient = await resolveTransferRecipient(exec, recipientInput);

        if (recipient.email && recipient.email.toLowerCase() === senderEmail) {
          throw new Error('No puedes enviarte equipos a ti mismo');
        }
        if (recipient.uid === user.uid) {
          throw new Error('No puedes enviarte equipos a ti mismo');
        }

        const senderUserRows = await exec('SELECT data FROM public.users WHERE id = $1', [user.uid]);
        const senderFarmRows = await exec('SELECT data FROM public.farms WHERE id = $1', [user.uid]);
        const recipientUserRows = await exec('SELECT data FROM public.users WHERE id = $1', [recipient.uid]);
        const recipientFarmRows = await exec('SELECT data FROM public.farms WHERE id = $1', [recipient.uid]);

        if (senderUserRows.length === 0 || senderFarmRows.length === 0) {
          throw new Error('Granja del remitente no encontrada');
        }
        if (recipientUserRows.length === 0 || recipientFarmRows.length === 0) {
          throw new Error('Granja del destinatario no encontrada');
        }

        const senderUser = senderUserRows[0].data as unknown as UserDoc;
        const senderFarm = senderFarmRows[0].data as unknown as FarmDoc;
        const recipientUser = recipientUserRows[0].data as unknown as UserDoc;
        const recipientFarm = recipientFarmRows[0].data as unknown as FarmDoc;

        // Verificar slot del destinatario
        const recipientSlots = BASE_FARM_SLOTS + (recipientUser.farmExtraSlots ?? 0);
        if (recipientFarm.asics.length >= recipientSlots) {
          throw new Error(`Farm slot limit reached (${recipientSlots}/${recipientSlots})`);
        }

        // Verificar listings activos
        const listings = await exec(
          "SELECT data FROM public.marketplace_listings WHERE data->>'sellerId' = $1",
          [user.uid]
        );
        for (const l of listings) {
          const listing = l.data as unknown as { asic?: { id?: string } };
          if (listing.asic?.id === asicId) {
            throw new Error('Cancela el anuncio del marketplace antes de enviar');
          }
        }

        const asicIndex = senderFarm.asics.findIndex((a) => a.id === asicId);
        if (asicIndex < 0) {
          throw new Error('Máquina no encontrada en tu granja');
        }

        const asic = senderFarm.asics[asicIndex];
        if (asic.disasterPaused) {
          throw new Error('Reanuda la máquina antes de enviarla');
        }

        const fee = transferFeeForType(asic.type);
        if (fee <= 0) {
          throw new Error('Tipo de máquina no válido');
        }
        if ((senderUser.balance ?? 0) < fee) {
          throw new Error(`Saldo insuficiente · comisión: ${fee} MCM`);
        }

        const now = Date.now();
        const remaining = senderFarm.asics.filter((a) => a.id !== asicId);
        const senderTotals = recalcFarmTotalsFromAsics(remaining);
        const requestId = crypto.randomUUID();

        await exec(
          `SELECT public.upsert_user($1, $2::jsonb)`,
          [user.uid, JSON.stringify({
            ...senderUser,
            balance: round2((senderUser.balance ?? 0) - fee),
            updatedAt: now,
          })]
        );
        await exec(
          `INSERT INTO public.farms (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [user.uid, JSON.stringify({ ...senderFarm, asics: remaining, ...senderTotals, updatedAt: now })]
        );

        const requestDoc = {
          id: requestId,
          senderUid: user.uid,
          senderEmail: senderUser.email ?? user.email,
          recipientUid: recipient.uid,
          recipientEmail: recipient.email,
          recipientLabel: recipient.label,
          originalAsicId: asicId,
          asicType: asic.type,
          fee,
          asic,
          status: 'pending',
          createdAt: now,
          updatedAt: now,
        };
        await exec(
          `INSERT INTO public.machine_transfer_requests (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [requestId, JSON.stringify(requestDoc)]
        );

        return {
          success: true,
          message: `Envío en proceso a ${recipient.label} · comisión ${fee} MCM`,
          data: {
            requestId,
            fee,
            recipientEmail: recipient.label,
            recipientUid: recipient.uid,
            asicType: asic.type,
            asicLevel: asic.level ?? 0,
          },
        };
      });

      return new Response(JSON.stringify(result), {
        status: 200, headers: { 'Content-Type': 'application/json' },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Internal error';
      return new Response(JSON.stringify({ error: msg }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }
  })
);