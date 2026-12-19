import { NATIONALITY_IDS } from '../config/nationalities';
import i18n from '../i18n';

const NICKNAME_RE = /^[a-zA-Z0-9_]{3,16}$/;
const BIRTHDATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function validateNickname(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return i18n.t('onboarding.profile.errors.nicknameRequired');
  if (!NICKNAME_RE.test(trimmed)) {
    return i18n.t('onboarding.profile.errors.nicknameFormat');
  }
  return null;
}

export function validateBirthdate(value: string): string | null {
  if (!BIRTHDATE_RE.test(value)) return i18n.t('onboarding.profile.errors.invalidDate');
  const date = new Date(`${value}T12:00:00`);
  if (Number.isNaN(date.getTime())) return i18n.t('onboarding.profile.errors.invalidDate');

  const now = new Date();
  if (date > now) return i18n.t('onboarding.profile.errors.futureDate');

  const minAge = 13;
  const minDate = new Date(
    now.getFullYear() - minAge,
    now.getMonth(),
    now.getDate()
  );
  if (date > minDate) return i18n.t('onboarding.profile.errors.minAge', { age: minAge });

  const maxAge = 120;
  const maxDate = new Date(
    now.getFullYear() - maxAge,
    now.getMonth(),
    now.getDate()
  );
  if (date < maxDate) return i18n.t('onboarding.profile.errors.invalidBirthdate');

  return null;
}

export function validateNationality(value: string): string | null {
  if (!value.trim()) return i18n.t('onboarding.profile.errors.nationalityRequired');
  if (!NATIONALITY_IDS.includes(value as (typeof NATIONALITY_IDS)[number])) {
    return i18n.t('onboarding.profile.errors.invalidNationality');
  }
  return null;
}

function hasRequiredProfileFields(
  user: {
    nickname?: string;
    birthdate?: string;
    nationality?: string;
  } | null | undefined
): boolean {
  return Boolean(
    user?.nickname?.trim() && user?.birthdate?.trim() && user?.nationality?.trim()
  );
}

/** Perfil de onboarding incompleto (nickname, fecha de nacimiento, nacionalidad). */
export function needsProfileSetup(
  user: {
    profileComplete?: boolean;
    nickname?: string;
    birthdate?: string;
    nationality?: string;
  } | null | undefined
): boolean {
  if (!user) return false;
  if (user.profileComplete === true) {
    return !hasRequiredProfileFields(user);
  }
  return !hasRequiredProfileFields(user);
}

export function isAreaTutorialSeen(
  user: { tutorialAreasSeen?: Record<string, boolean> } | null | undefined,
  areaId: string
): boolean {
  return Boolean(user?.tutorialAreasSeen?.[areaId]);
}
