import { HttpsError, legacyOnCall, openOnCall } from './callable';
import { assertIsAdmin } from './admin';
import { enforceAdminRateLimit } from './security';
import { db } from './firebaseAdmin';
import { TELEGRAM_SECRETS } from './telegram';
import {
  fireTelegramNotify,
  notifyCreatorApplication,
} from './telegramNotifications';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/i;
const MIN_PITCH = 20;
const MAX_PITCH = 2000;
const MAX_CHANNEL = 200;
const MAX_TELEGRAM = 64;

export interface SubmitCreatorApplicationRequest {
  email?: string;
  telegram?: string;
  youtubeChannel?: string;
  tiktokChannel?: string;
  pitch?: string;
  locale?: string;
  website?: string;
}

function trim(value: unknown, max: number): string {
  return String(value ?? '')
    .trim()
    .slice(0, max);
}

function validatePayload(data: SubmitCreatorApplicationRequest) {
  if (data.website?.trim()) {
    throw new HttpsError('invalid-argument', 'Invalid submission');
  }

  const email = trim(data.email, 120).toLowerCase();
  const telegram = trim(data.telegram, MAX_TELEGRAM);
  const youtubeChannel = trim(data.youtubeChannel, MAX_CHANNEL);
  const tiktokChannel = trim(data.tiktokChannel, MAX_CHANNEL);
  const pitch = trim(data.pitch, MAX_PITCH);
  const locale = trim(data.locale, 8).toLowerCase() || 'es';

  if (!email || !EMAIL_RE.test(email)) {
    throw new HttpsError('invalid-argument', 'Invalid email');
  }
  if (!telegram || telegram.length < 3) {
    throw new HttpsError('invalid-argument', 'Invalid telegram');
  }
  if (!youtubeChannel && !tiktokChannel) {
    throw new HttpsError('invalid-argument', 'Channel required');
  }
  if (pitch.length < MIN_PITCH) {
    throw new HttpsError('invalid-argument', 'Pitch too short');
  }

  return { email, telegram, youtubeChannel, tiktokChannel, pitch, locale };
}

export const submitCreatorApplication = openOnCall(
  'submitCreatorApplication',
  async (data: SubmitCreatorApplicationRequest) => {
    const payload = validatePayload(data ?? {});
    const now = Date.now();

    const docRef = await db.collection('creator_applications').add({
      ...payload,
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    });

    fireTelegramNotify(
      () =>
        notifyCreatorApplication({
          applicationId: docRef.id,
          ...payload,
        }),
      'creatorApplication'
    );

    return {
      success: true,
      message: 'Application received',
      data: { applicationId: docRef.id },
    };
  },
  { secrets: [...TELEGRAM_SECRETS] }
);

type CreatorApplicationStatus = 'pending' | 'reviewed' | 'accepted' | 'rejected';

interface CreatorApplicationDoc {
  email: string;
  telegram: string;
  youtubeChannel: string;
  tiktokChannel: string;
  pitch: string;
  locale: string;
  status: CreatorApplicationStatus;
  createdAt: number;
  updatedAt: number;
}

function mapApplication(id: string, data: CreatorApplicationDoc) {
  return {
    id,
    email: data.email,
    telegram: data.telegram,
    youtubeChannel: data.youtubeChannel ?? '',
    tiktokChannel: data.tiktokChannel ?? '',
    pitch: data.pitch,
    locale: data.locale ?? 'es',
    status: data.status ?? 'pending',
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
  };
}

export const getCreatorApplicationsAdmin = legacyOnCall(async (data, auth) => {
  await assertIsAdmin(auth);
  await enforceAdminRateLimit(auth.uid, 'getCreatorApplicationsAdmin');

  const limit = Math.min(200, Math.max(10, Number(data?.limit) || 100));

  const snap = await db
    .collection('creator_applications')
    .orderBy('createdAt', 'desc')
    .limit(limit)
    .get();

  const applications = snap.docs.map((doc) =>
    mapApplication(doc.id, doc.data() as CreatorApplicationDoc)
  );

  const pendingCount = applications.filter((item) => item.status === 'pending').length;

  return {
    success: true,
    data: {
      applications,
      total: applications.length,
      pendingCount,
    },
  };
});

export const updateCreatorApplicationStatus = legacyOnCall(async (data, auth) => {
  await assertIsAdmin(auth);
  await enforceAdminRateLimit(auth.uid, 'updateCreatorApplicationStatus');

  const applicationId = String(data?.applicationId ?? '').trim();
  const status = String(data?.status ?? '').trim() as CreatorApplicationStatus;
  const allowed: CreatorApplicationStatus[] = ['pending', 'reviewed', 'accepted', 'rejected'];

  if (!applicationId) {
    throw new HttpsError('invalid-argument', 'Application id required');
  }
  if (!allowed.includes(status)) {
    throw new HttpsError('invalid-argument', 'Invalid status');
  }

  const ref = db.collection('creator_applications').doc(applicationId);
  const docSnap = await ref.get();
  if (!docSnap.exists) {
    throw new HttpsError('not-found', 'Application not found');
  }

  const now = Date.now();
  await ref.update({ status, updatedAt: now });

  return {
    success: true,
    data: mapApplication(applicationId, {
      ...(docSnap.data() as CreatorApplicationDoc),
      status,
      updatedAt: now,
    }),
  };
});
