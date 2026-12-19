import { logger } from 'firebase-functions/v2';
import { HttpsError, legacyOnCall, openOnCall } from './callable';
import { assertIsAdmin } from './admin';
import { enforceAdminRateLimit } from './security';
import { db } from './firebaseAdmin';

const MIN_DESCRIPTION = 10;
const MAX_DESCRIPTION = 2000;
const MAX_TELEGRAM = 64;

export interface SubmitBugReportRequest {
  description?: string;
  telegram?: string;
  locale?: string;
  page?: string;
  userAgent?: string;
  /** Honeypot — debe estar vacío */
  website?: string;
  /** @deprecated Usar telegram */
  email?: string;
}

function trim(value: unknown, max: number): string {
  return String(value ?? '')
    .trim()
    .slice(0, max);
}

function validateSubmitPayload(data: SubmitBugReportRequest) {
  if (data.website?.trim()) {
    throw new HttpsError('invalid-argument', 'Invalid submission');
  }

  const description = trim(data.description, MAX_DESCRIPTION);
  const telegram = trim(data.telegram ?? data.email, MAX_TELEGRAM);
  const locale = trim(data.locale, 8).toLowerCase() || 'es';
  const page = trim(data.page, 64) || 'login';
  const userAgent = trim(data.userAgent, 512);

  if (description.length < MIN_DESCRIPTION) {
    throw new HttpsError('invalid-argument', 'Description too short');
  }

  return { description, telegram, locale, page, userAgent };
}

export const submitBugReport = openOnCall('submitBugReport', async (data: SubmitBugReportRequest) => {
  const payload = validateSubmitPayload(data ?? {});
  const now = Date.now();

  const docRef = await db.collection('bug_reports').add({
    ...payload,
    status: 'pending',
    source: 'login',
    createdAt: now,
    updatedAt: now,
  });

  logger.info('submitBugReport', { id: docRef.id, page: payload.page });

  return {
    success: true,
    message: 'Bug report received',
    data: { reportId: docRef.id },
  };
});

export type BugReportStatus = 'pending' | 'reviewed' | 'resolved' | 'dismissed';

interface BugReportDoc {
  description: string;
  telegram?: string;
  email?: string;
  locale: string;
  page: string;
  userAgent: string;
  source: string;
  status: BugReportStatus;
  createdAt: number;
  updatedAt: number;
}

function mapBugReport(id: string, data: BugReportDoc) {
  return {
    id,
    description: data.description,
    telegram: data.telegram?.trim() || data.email?.trim() || '',
    locale: data.locale ?? 'es',
    page: data.page ?? 'login',
    userAgent: data.userAgent ?? '',
    source: data.source ?? 'login',
    status: data.status ?? 'pending',
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
  };
}

export const getBugReportsAdmin = legacyOnCall(async (data, auth) => {
  await assertIsAdmin(auth);
  await enforceAdminRateLimit(auth.uid, 'getBugReportsAdmin');

  const limit = Math.min(200, Math.max(10, Number(data?.limit) || 100));

  const snap = await db
    .collection('bug_reports')
    .orderBy('createdAt', 'desc')
    .limit(limit)
    .get();

  const reports = snap.docs.map((doc) => mapBugReport(doc.id, doc.data() as BugReportDoc));
  const pendingCount = reports.filter((item) => item.status === 'pending').length;

  return {
    success: true,
    data: {
      reports,
      total: reports.length,
      pendingCount,
    },
  };
});

export const updateBugReportStatus = legacyOnCall(async (data, auth) => {
  await assertIsAdmin(auth);
  await enforceAdminRateLimit(auth.uid, 'updateBugReportStatus');

  const reportId = String(data?.reportId ?? '').trim();
  const status = String(data?.status ?? '').trim() as BugReportStatus;
  const allowed: BugReportStatus[] = ['pending', 'reviewed', 'resolved', 'dismissed'];

  if (!reportId) {
    throw new HttpsError('invalid-argument', 'Report id required');
  }
  if (!allowed.includes(status)) {
    throw new HttpsError('invalid-argument', 'Invalid status');
  }

  const ref = db.collection('bug_reports').doc(reportId);
  const docSnap = await ref.get();
  if (!docSnap.exists) {
    throw new HttpsError('not-found', 'Report not found');
  }

  const now = Date.now();
  await ref.update({ status, updatedAt: now });

  return {
    success: true,
    data: mapBugReport(reportId, {
      ...(docSnap.data() as BugReportDoc),
      status,
      updatedAt: now,
    }),
  };
});
