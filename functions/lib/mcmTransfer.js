"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendMcm = void 0;
const admin = __importStar(require("firebase-admin"));
const callable_1 = require("./callable");
const firebaseAdmin_1 = require("./firebaseAdmin");
const mcmTransfer_1 = require("./config/mcmTransfer");
const resolveTransferRecipient_1 = require("./resolveTransferRecipient");
const userNotifications_1 = require("./userNotifications");
function logMcmTransferTransaction(transaction, params) {
    const ref = firebaseAdmin_1.db.collection('user_transactions').doc();
    transaction.set(ref, {
        uid: params.uid,
        type: params.type,
        amountMcm: params.amountMcm,
        status: 'completed',
        description: params.counterpartyLabel,
        counterpartyUid: params.counterpartyUid,
        transferId: params.transferId,
        createdAt: params.createdAt,
        ts: params.createdAt,
        createdAtServer: admin.firestore.FieldValue.serverTimestamp(),
    });
}
exports.sendMcm = (0, callable_1.economyOnCall)('sendMcm', async (data, auth) => {
    if (!auth) {
        throw new callable_1.HttpsError('unauthenticated', 'Must be authenticated');
    }
    const recipientInput = String(data?.recipient ?? '').trim();
    const amountRaw = Number(data?.amountMcm);
    const amountMcm = (0, mcmTransfer_1.roundMcm)(amountRaw);
    if (!recipientInput) {
        throw new callable_1.HttpsError('invalid-argument', 'Indica un correo o nickname de destinatario válido');
    }
    if (!Number.isFinite(amountMcm) || amountMcm < mcmTransfer_1.MCM_TRANSFER_MIN_AMOUNT) {
        throw new callable_1.HttpsError('invalid-argument', `El monto mínimo para enviar es ${mcmTransfer_1.MCM_TRANSFER_MIN_AMOUNT} MCM`);
    }
    if (amountMcm > mcmTransfer_1.MCM_TRANSFER_MAX_AMOUNT) {
        throw new callable_1.HttpsError('invalid-argument', `El monto máximo por envío es ${mcmTransfer_1.MCM_TRANSFER_MAX_AMOUNT} MCM`);
    }
    const senderUid = auth.uid;
    const senderEmail = (auth.token.email || '').trim().toLowerCase();
    const recipient = await (0, resolveTransferRecipient_1.resolveTransferRecipient)(recipientInput);
    if (recipient.uid === senderUid || (recipient.email && recipient.email.toLowerCase() === senderEmail)) {
        throw new callable_1.HttpsError('failed-precondition', 'No puedes enviarte MCM a ti mismo');
    }
    const result = await firebaseAdmin_1.db.runTransaction(async (transaction) => {
        const senderRef = firebaseAdmin_1.db.collection('users').doc(senderUid);
        const recipientRef = firebaseAdmin_1.db.collection('users').doc(recipient.uid);
        const [senderSnap, recipientSnap] = await Promise.all([
            transaction.get(senderRef),
            transaction.get(recipientRef),
        ]);
        if (!senderSnap.exists || !recipientSnap.exists) {
            throw new callable_1.HttpsError('not-found', 'Usuario no encontrado');
        }
        const sender = senderSnap.data();
        const recipientUser = recipientSnap.data();
        if (sender.blocked === true) {
            throw new callable_1.HttpsError('failed-precondition', 'Tu cuenta no puede enviar MCM en este momento');
        }
        if (recipientUser.blocked === true) {
            throw new callable_1.HttpsError('failed-precondition', 'El destinatario no puede recibir MCM en este momento');
        }
        const eligibility = (0, mcmTransfer_1.getMcmTransferEligibility)(sender.createdAt, {
            bypassAgeLock: sender.mcmTransferBypassAgeLock === true,
        });
        if (!eligibility.allowed) {
            throw new callable_1.HttpsError('failed-precondition', `Solo puedes enviar MCM tras ${eligibility.daysRemaining} día(s) más de antigüedad en el juego`);
        }
        if (sender.balance < amountMcm) {
            throw new callable_1.HttpsError('failed-precondition', 'Saldo insuficiente');
        }
        const now = Date.now();
        const senderBalanceAfter = (0, mcmTransfer_1.roundMcm)(sender.balance - amountMcm);
        const recipientBalanceAfter = (0, mcmTransfer_1.roundMcm)(recipientUser.balance + amountMcm);
        const transferRef = firebaseAdmin_1.db.collection('mcm_transfers').doc();
        const transferId = transferRef.id;
        transaction.update(senderRef, {
            balance: senderBalanceAfter,
            updatedAt: now,
        });
        transaction.update(recipientRef, {
            balance: recipientBalanceAfter,
            updatedAt: now,
        });
        transaction.set(transferRef, {
            id: transferId,
            senderUid,
            senderEmail: sender.email,
            recipientUid: recipient.uid,
            recipientEmail: recipientUser.email,
            recipientLabel: recipient.label,
            amountMcm,
            senderBalanceAfter,
            recipientBalanceAfter,
            createdAt: now,
        });
        logMcmTransferTransaction(transaction, {
            uid: senderUid,
            type: 'mcm_transfer_sent',
            amountMcm,
            counterpartyLabel: recipient.label,
            counterpartyUid: recipient.uid,
            transferId,
            createdAt: now,
        });
        logMcmTransferTransaction(transaction, {
            uid: recipient.uid,
            type: 'mcm_transfer_received',
            amountMcm,
            counterpartyLabel: sender.email || senderUid,
            counterpartyUid: senderUid,
            transferId,
            createdAt: now,
        });
        (0, userNotifications_1.queueUserNotification)(transaction, {
            uid: senderUid,
            type: 'mcm_sent',
            params: {
                amount: amountMcm,
                recipient: recipient.label,
            },
            createdAt: now,
        });
        (0, userNotifications_1.queueUserNotification)(transaction, {
            uid: recipient.uid,
            type: 'mcm_received',
            params: {
                amount: amountMcm,
                sender: sender.email || senderUid,
            },
            createdAt: now,
        });
        return {
            success: true,
            message: `Enviaste ${amountMcm} MCM a ${recipient.label}`,
            data: {
                transferId,
                amountMcm,
                recipientLabel: recipient.label,
                recipientUid: recipient.uid,
                newBalance: senderBalanceAfter,
            },
        };
    });
    return result;
});
//# sourceMappingURL=mcmTransfer.js.map