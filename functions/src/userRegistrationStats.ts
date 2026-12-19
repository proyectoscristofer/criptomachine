import { FieldValue, type Transaction } from 'firebase-admin/firestore';
import { db } from './firebaseAdmin';
import {
  NATIONALITY_LABELS_ES,
  normalizeNationality,
  type NationalityId,
} from './config/nationalities';

export const USER_REGISTRATION_STATS_PATH = 'stats/userRegistrationsByNationality';

export interface RegistrationCountryCounts {
  counts: Partial<Record<NationalityId, number>>;
  total: number;
}

export function incrementRegistrationNationality(
  transaction: Transaction,
  nationality: NationalityId,
  now = Date.now()
): void {
  const ref = db.doc(USER_REGISTRATION_STATS_PATH);
  transaction.set(
    ref,
    {
      [`counts.${nationality}`]: FieldValue.increment(1),
      total: FieldValue.increment(1),
      updatedAt: now,
    },
    { merge: true }
  );
}

async function backfillRegistrationStatsFromUsers(): Promise<RegistrationCountryCounts> {
  const counts: Partial<Record<NationalityId, number>> = {};
  let total = 0;

  const usersSnap = await db.collection('users').where('profileComplete', '==', true).get();
  for (const doc of usersSnap.docs) {
    const nationality = normalizeNationality(String(doc.data().nationality ?? ''));
    if (!nationality) continue;
    counts[nationality] = (counts[nationality] ?? 0) + 1;
    total += 1;
  }

  await db.doc(USER_REGISTRATION_STATS_PATH).set(
    { counts, total, updatedAt: Date.now() },
    { merge: true }
  );

  return { counts, total };
}

export async function getRegistrationCountryCounts(): Promise<RegistrationCountryCounts> {
  const snap = await db.doc(USER_REGISTRATION_STATS_PATH).get();
  const data = snap.data();

  if (snap.exists && typeof data?.total === 'number' && data.total > 0) {
    const counts = (data.counts ?? {}) as Partial<Record<NationalityId, number>>;
    return { counts, total: data.total };
  }

  return backfillRegistrationStatsFromUsers();
}

export async function getTotalUserCount(): Promise<number> {
  const snap = await db.collection('users').count().get();
  return snap.data().count;
}

export function nationalityLabelEs(id: NationalityId): string {
  return NATIONALITY_LABELS_ES[id] ?? id;
}

export function formatRegistrationCountryLines(
  stats: RegistrationCountryCounts,
  escapeHtml: (value: string) => string
): string[] {
  const entries = Object.entries(stats.counts)
    .filter((entry): entry is [NationalityId, number] => {
      const [, count] = entry;
      return typeof count === 'number' && count > 0;
    })
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));

  if (entries.length === 0) {
    return ['', '🌍 <b>Registrados por país</b>: <i>sin datos aún</i>'];
  }

  const lines = [
    '',
    `🌍 <b>Registrados por país</b> (${stats.total} total):`,
  ];

  for (const [id, count] of entries) {
    const label = NATIONALITY_LABELS_ES[id] ?? id;
    lines.push(`• ${escapeHtml(label)}: <b>${count}</b>`);
  }

  return lines;
}
