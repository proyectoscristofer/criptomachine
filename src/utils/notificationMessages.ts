import type { TFunction } from 'i18next';
import type { UserNotification, UserNotificationType } from '../types';

const TYPE_ICONS: Record<UserNotificationType, string> = {
  referral_signup: '👤',
  referral_points: '🎯',
  referral_coupons: '⚡',
  referral_reward: '🎁',
  deposit_credited: '💰',
  withdrawal_completed: '✅',
  withdrawal_failed: '⚠️',
  marketplace_purchase: '🛒',
  marketplace_sale: '🏪',
  mcm_sent: '📤',
  mcm_received: '💸',
  farm_job_offer_received: '👷',
  farm_job_offer_accepted: '✅',
  farm_job_offer_rejected: '❌',
  farm_job_cancelled: '🚫',
  farm_job_action_reminder: '⏰',
};

export function getNotificationIcon(type: UserNotificationType): string {
  return TYPE_ICONS[type] ?? '🔔';
}

export function formatNotificationMessage(
  notification: UserNotification,
  t: TFunction
): string {
  const params = notification.params ?? {};

  switch (notification.type) {
    case 'referral_signup':
      return t('notifications.referralSignup', {
        nickname: params.referralNickname || t('notifications.unknownPlayer'),
      });
    case 'referral_points':
      return t('notifications.referralPoints', {
        points: params.points ?? 1,
        totalPoints: params.totalPoints ?? params.points ?? 1,
        nickname: params.referralNickname || t('notifications.unknownPlayer'),
      });
    case 'referral_coupons':
      return t('notifications.referralCoupons', {
        coupons: params.coupons ?? 0,
        nickname: params.referralNickname || t('notifications.unknownPlayer'),
      });
    case 'referral_reward':
      return t('notifications.referralReward', {
        machine: params.machineType ?? 'Spark-V1',
        pointsSpent: params.pointsSpent ?? 4,
      });
    case 'deposit_credited':
      return t('notifications.depositCredited', {
        amount: Number(params.amount ?? 0).toFixed(1),
        asset: params.asset || 'MCM',
      });
    case 'withdrawal_completed':
      return t('notifications.withdrawalCompleted', {
        net: Number(params.netMcm ?? params.amount ?? 0).toFixed(1),
      });
    case 'withdrawal_failed':
      return t('notifications.withdrawalFailed', {
        amount: Number(params.amount ?? 0).toFixed(1),
      });
    case 'marketplace_purchase':
      return t('notifications.marketplacePurchase', {
        amount: Number(params.amount ?? 0).toFixed(1),
        machine: params.machineType || t('notifications.genericMachine'),
      });
    case 'marketplace_sale':
      return t('notifications.marketplaceSale', {
        amount: Number(params.amount ?? 0).toFixed(1),
        machine: params.machineType || t('notifications.genericMachine'),
      });
    case 'mcm_sent':
      return t('notifications.mcmSent', {
        amount: Number(params.amount ?? 0).toFixed(2),
        recipient: params.recipient || t('notifications.unknownPlayer'),
      });
    case 'mcm_received':
      return t('notifications.mcmReceived', {
        amount: Number(params.amount ?? 0).toFixed(2),
        sender: params.sender || t('notifications.unknownPlayer'),
      });
    case 'farm_job_offer_received':
      return t('notifications.farmJobOfferReceived', {
        nickname: params.ownerNickname || t('notifications.unknownPlayer'),
        fee: Number(params.feeMcm ?? 0).toFixed(2),
      });
    case 'farm_job_offer_accepted':
      return t('notifications.farmJobOfferAccepted', {
        nickname: params.workerNickname || t('notifications.unknownPlayer'),
        fee: Number(params.feeMcm ?? 0).toFixed(2),
      });
    case 'farm_job_offer_rejected':
      return t('notifications.farmJobOfferRejected', {
        nickname: params.workerNickname || t('notifications.unknownPlayer'),
      });
    case 'farm_job_cancelled':
      return t('notifications.farmJobCancelled', {
        nickname: params.byNickname || t('notifications.unknownPlayer'),
      });
    case 'farm_job_action_reminder':
      return t('notifications.farmJobActionReminder', {
        nickname: params.ownerNickname || t('notifications.unknownPlayer'),
        action: params.action || 'turn',
      });
    default:
      return t('notifications.generic');
  }
}

export function formatNotificationTime(timestamp: number, t: TFunction): string {
  const diffMs = Math.max(0, Date.now() - timestamp);
  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 1) return t('notifications.time.justNow');
  if (minutes < 60) return t('notifications.time.minutes', { count: minutes });
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return t('notifications.time.hours', { count: hours });
  const days = Math.floor(hours / 24);
  return t('notifications.time.days', { count: days });
}
