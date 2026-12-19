/// <reference lib="deno.ns" />
// sendMcm — envía MCM a otro usuario.
// Equivalente a la Cloud Function sendMcm de Firebase.

import { withCors, requireUser, type AuthUser } from '../_shared/auth.ts';
import { transaction } from '../_shared/db.ts';

const MCM_TRANSFER_MIN_AMOUNT = 1;
const MCM_TRANSFER_MAX_AMOUNT = 10000;
const MCM_TRANSFER_AGE_LOCK_MS = 90 * 24 * 60 * 60 * 1000; // 3 meses

function roundMcm(n: number): number {
  return Math.round(n * 100) / 100;
}

interface UserDoc {
  uid: string;
  email: string;
  balance: number;
  blocked?: boolean;
  createdAt: number;
  mcmTransferBypassAgeLock?: boolean;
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
    const recipientInput = String(body.recipient ?? '').trim();
    const amountMcm = roundMcm(Number(body.amountMcm));

    if (!recipientInput) {
      return new Response(JSON.stringify({ error: 'Indica un correo o nickname de destinatario válido' }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }
    if (!Number.isFinite(amountMcm) || amountMcm < MCM_TRANSFER_MIN_AMOUNT) {
      return new Response(
        JSON.stringify({ error: `El monto mínimo para enviar es ${MCM_TRANSFER_MIN_AMOUNT} MCM` }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }
    if (amountMcm > MCM_TRANSFER_MAX_AMOUNT) {
      return new Response(
        JSON.stringify({ error: `El monto máximo por envío es ${MCM_TRANSFER_MAX_AMOUNT} MCM` }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    try {
      const result = await transaction(async (exec) => {
        // Resolver destinatario (por email o nickname)
        const lower = recipientInput.toLowerCase();
        let recipientRows = await exec(
          "SELECT id, data FROM public.users WHERE data->>'email' = $1 LIMIT 1",
          [lower]
        );
        if (recipientRows.length === 0) {
          recipientRows = await exec(
            "SELECT id, data FROM public.users WHERE data->>'nickname' = $1 LIMIT 1",
          [recipientInput]
          );
        }
        if (recipientRows.length === 0) {
          throw new Error('Destinatario no encontrado');
        }
        const recipientId = String(recipientRows[0].id);
        const recipientData = recipientRows[0].data as unknown as UserDoc;

        if (recipientId === user.uid) {
          throw new Error('No puedes enviarte MCM a ti mismo');
        }

        const senderRows = await exec('SELECT data FROM public.users WHERE id = $1', [user.uid]);
        if (senderRows.length === 0) throw new Error('Usuario no encontrado');
        const sender = senderRows[0].data as unknown as UserDoc;

        if (sender.blocked === true) {
          throw new Error('Tu cuenta no puede enviar MCM en este momento');
        }
        if (recipientData.blocked === true) {
          throw new Error('El destinatario no puede recibir MCM en este momento');
        }

        // Bloqueo de antigüedad (3 meses)
        const now = Date.now();
        if (!sender.mcmTransferBypassAgeLock && now - (sender.createdAt ?? 0) < MCM_TRANSFER_AGE_LOCK_MS) {
          throw new Error('Tu cuenta debe tener al menos 3 meses para enviar MCM');
        }

        if ((sender.balance ?? 0) < amountMcm) {
          throw new Error('Saldo insuficiente');
        }

        const senderNewBalance = roundMcm((sender.balance ?? 0) - amountMcm);
        const recipientNewBalance = roundMcm((recipientData.balance ?? 0) + amountMcm);
        const transferId = crypto.randomUUID();

        await exec(
          `INSERT INTO public.users (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [user.uid, JSON.stringify({ ...sender, balance: senderNewBalance, updatedAt: now })]
        );
        await exec(
          `INSERT INTO public.users (id, data) VALUES ($1, $2::jsonb)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = extract(epoch from now()) * 1000`,
          [recipientId, JSON.stringify({ ...recipientData, balance: recipientNewBalance, updatedAt: now })]
        );

        // Registrar transacciones
        const txSent = {
          uid: user.uid,
          type: 'mcm_transfer_sent',
          amountMcm: -amountMcm,
          status: 'completed',
          description: `Enviado a ${recipientData.email ?? recipientInput}`,
          counterpartyUid: recipientId,
          transferId,
          createdAt: now,
        };
        const txReceived = {
          uid: recipientId,
          type: 'mcm_transfer_received',
          amountMcm,
          status: 'completed',
          description: `Recibido de ${sender.email ?? user.uid}`,
          counterpartyUid: user.uid,
          transferId,
          createdAt: now,
        };
        await exec(
          `INSERT INTO public.user_transactions (id, data) VALUES ($1, $2::jsonb)`,
          [crypto.randomUUID(), JSON.stringify(txSent)]
        );
        await exec(
          `INSERT INTO public.user_transactions (id, data) VALUES ($1, $2::jsonb)`,
          [crypto.randomUUID(), JSON.stringify(txReceived)]
        );

        return {
          success: true,
          message: 'MCM enviados',
          data: { transferId, amountMcm, newBalance: senderNewBalance },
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
