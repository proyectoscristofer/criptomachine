import i18n from '../i18n';
import { USER_BLOCK_REASON_MULTIACCOUNTS } from '../config/userBlockReasons';

/** Mensaje mostrado al usuario cuando su acceso está bloqueado. */
export function getAccountBlockedMessage(blockedReason?: string | null): string {
  if (blockedReason === USER_BLOCK_REASON_MULTIACCOUNTS) {
    return i18n.t('auth.email.accountBlockedTerms');
  }
  return i18n.t('auth.email.accountBlocked');
}
