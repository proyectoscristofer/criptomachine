import i18n from '../i18n';

/** Extract a user-facing message from Firebase callable errors */
export function getCallableErrorMessage(error: unknown, fallback: string): string {
  const code =
    error && typeof error === 'object' && 'code' in error
      ? String((error as { code?: string }).code)
      : '';

  if (code === 'functions/permission-denied' || code === 'permission-denied') {
    if (error && typeof error === 'object' && 'message' in error) {
      const msg = String((error as { message: string }).message);
      if (msg && !/^INTERNAL$/i.test(msg.trim()) && !/insufficient permissions/i.test(msg)) {
        return msg;
      }
    }
    return i18n.t('errors.callable.permissionDenied');
  }
  if (code === 'functions/unauthenticated' || code === 'unauthenticated') {
    return i18n.t('errors.callable.unauthenticated');
  }
  if (code === 'functions/resource-exhausted' || code === 'resource-exhausted') {
    return i18n.t('errors.callable.resourceExhausted');
  }
  if (code === 'functions/unavailable' || code === 'unavailable') {
    if (error && typeof error === 'object' && 'message' in error) {
      const msg = String((error as { message: string }).message);
      if (msg && !/^INTERNAL$/i.test(msg.trim())) return msg;
    }
    return fallback;
  }
  if (code === 'functions/internal' || code === 'internal') {
    return fallback;
  }

  if (error && typeof error === 'object' && 'message' in error) {
    const msg = String((error as { message: string }).message);
    if (/insufficient permissions/i.test(msg)) {
      return i18n.t('errors.callable.insufficientPermissions');
    }
    if (msg && !/^INTERNAL$/i.test(msg.trim())) {
      return msg;
    }
  }
  if (error && typeof error === 'object' && 'details' in error) {
    const details = (error as { details: unknown }).details;
    if (details != null && String(details).trim() !== '') {
      return String(details);
    }
  }
  return fallback;
}
