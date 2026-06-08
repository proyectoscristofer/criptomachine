import i18n from '../i18n';

export function getFirestoreErrorMessage(error: unknown, fallback: string): string {
  const code =
    error && typeof error === 'object' && 'code' in error
      ? String((error as { code?: string }).code)
      : '';
  const message =
    error && typeof error === 'object' && 'message' in error
      ? String((error as { message?: string }).message)
      : '';

  if (code === 'permission-denied' || /insufficient permissions/i.test(message)) {
    return i18n.t('errors.firestore.permissionDenied');
  }
  if (code === 'unauthenticated') {
    return i18n.t('errors.firestore.unauthenticated');
  }
  if (message) return message;
  return fallback;
}
