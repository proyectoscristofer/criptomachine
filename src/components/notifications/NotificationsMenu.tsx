import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { ModalPortal } from '../ui/ModalPortal';
import { Button, HudIconButton } from '../Button';
import {
  useBulletinNotifications,
  type BulletinNotificationTab,
} from '../../hooks/useBulletinNotifications';
import { useNotifications } from '../../hooks/useNotifications';
import { bulletinTagKey } from '../../services/gameBulletinService';
import { formatNewsDate } from '../news/NewsShell';
import { mediaUrl, MEDIA_NEWS_PATH } from '../../config/siteUrls';
import {
  formatNotificationMessage,
  formatNotificationTime,
  getNotificationIcon,
} from '../../utils/notificationMessages';
import type { BulletinArticle } from '../../services/gameBulletinService';
import type { UserNotification } from '../../types';

type NotificationMenuTab = BulletinNotificationTab | 'activity';

function BellIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-[1.15rem] h-[1.15rem] sm:w-[1.25rem] sm:h-[1.25rem]"
      aria-hidden
    >
      <path d="M18 8a6 6 0 1 0-12 0c0 7-3 7-3 7h18s-3 0-3-7" />
      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </svg>
  );
}

const TABS: { id: NotificationMenuTab; labelKey: string; icon: string }[] = [
  { id: 'activity', labelKey: 'notifications.tabs.activity', icon: '👤' },
  { id: 'news', labelKey: 'notifications.tabs.news', icon: '📰' },
  { id: 'updates', labelKey: 'notifications.tabs.updates', icon: '🚀' },
  { id: 'fixes', labelKey: 'notifications.tabs.fixes', icon: '🛠️' },
];

const FARM_JOB_NOTIFICATION_TYPES = new Set([
  'farm_job_offer_received',
  'farm_job_offer_accepted',
  'farm_job_offer_rejected',
  'farm_job_cancelled',
  'farm_job_action_reminder',
]);

function UserNotificationItem({
  notification,
  unread,
  onRead,
}: {
  notification: UserNotification;
  unread: boolean;
  onRead: () => void;
}) {
  const { t } = useTranslation();
  const message = formatNotificationMessage(notification, t);
  const timeLabel = formatNotificationTime(notification.createdAt, t);

  return (
    <li>
      <button
        type="button"
        onClick={onRead}
        className={`w-full text-left rounded-xl border px-3 py-2.5 transition-colors ${
          unread
            ? 'border-cyan-500/30 bg-cyan-500/10 hover:bg-cyan-500/15'
            : 'border-white/10 bg-black/20 hover:bg-black/30'
        }`}
      >
        <div className="flex items-start gap-2.5">
          <span
            className="w-10 h-10 rounded-lg shrink-0 border border-white/10 bg-slate-900/80 flex items-center justify-center text-base"
            aria-hidden
          >
            {getNotificationIcon(notification.type)}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5 mb-1">
              {unread && (
                <span className="text-[9px] uppercase tracking-wide font-semibold text-purple-300">
                  {t('notifications.newBadge')}
                </span>
              )}
            </div>
            <p className={`text-xs sm:text-sm leading-snug ${unread ? 'text-white' : 'text-slate-300'}`}>
              {message}
            </p>
            <time className="text-[10px] text-slate-500 mt-1 block">{timeLabel}</time>
          </div>
          {unread && (
            <span
              className="mt-1.5 w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.8)] shrink-0"
              aria-hidden
            />
          )}
        </div>
      </button>
    </li>
  );
}

function BulletinNotificationItem({
  article,
  unread,
  onOpen,
}: {
  article: BulletinArticle;
  unread: boolean;
  onOpen: () => void;
}) {
  const { t, i18n } = useTranslation();
  const href = `${mediaUrl(MEDIA_NEWS_PATH)}/${article.slug}`;
  const tagKey = bulletinTagKey(article.slug);
  const dateLabel = formatNewsDate(article.publishedAt, i18n.language);

  return (
    <li>
      <a
        href={href}
        onClick={onOpen}
        className={`block rounded-xl border px-3 py-2.5 transition-colors no-underline ${
          unread
            ? 'border-cyan-500/30 bg-cyan-500/10 hover:bg-cyan-500/15'
            : 'border-white/10 bg-black/20 hover:bg-black/30'
        }`}
      >
        <div className="flex items-start gap-2.5">
          {article.imageUrl ? (
            <img
              src={article.imageUrl}
              alt=""
              className="w-10 h-10 rounded-lg object-cover shrink-0 border border-white/10"
              loading="lazy"
            />
          ) : (
            <span
              className="w-10 h-10 rounded-lg shrink-0 border border-white/10 bg-slate-900/80 flex items-center justify-center text-base"
              aria-hidden
            >
              📋
            </span>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5 mb-1">
              <span className="text-[9px] uppercase tracking-wide font-semibold text-cyan-400/90">
                {t(tagKey)}
              </span>
              {unread && (
                <span className="text-[9px] uppercase tracking-wide font-semibold text-purple-300">
                  {t('notifications.newBadge')}
                </span>
              )}
            </div>
            <p className={`text-xs sm:text-sm leading-snug ${unread ? 'text-white' : 'text-slate-300'}`}>
              {article.title}
            </p>
            <p className="text-[10px] sm:text-xs text-slate-500 mt-1 line-clamp-2">{article.excerpt}</p>
            <time className="text-[10px] text-slate-500 mt-1 block" dateTime={article.publishedAt}>
              {dateLabel}
            </time>
          </div>
          {unread && (
            <span
              className="mt-1.5 w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.8)] shrink-0"
              aria-hidden
            />
          )}
        </div>
      </a>
    </li>
  );
}

interface NotificationsMenuProps {
  onOpenJobs?: () => void;
}

export const NotificationsMenu: React.FC<NotificationsMenuProps> = ({ onOpenJobs }) => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<NotificationMenuTab>('activity');
  const { groups, loading: bulletinLoading, unreadCount: bulletinUnread, isUnread, markRead, markAllRead } =
    useBulletinNotifications();
  const {
    notifications: activityNotifications,
    unreadCount: activityUnread,
    loading: activityLoading,
    markRead: markActivityRead,
    markAllRead: markAllActivityRead,
  } = useNotifications();

  const handleActivityRead = (notification: UserNotification) => {
    void markActivityRead(notification.id);
    if (FARM_JOB_NOTIFICATION_TYPES.has(notification.type)) {
      setOpen(false);
      onOpenJobs?.();
    }
  };

  const totalUnread = bulletinUnread + activityUnread;

  useEffect(() => {
    if (open && activityUnread > 0) {
      setTab('activity');
    }
  }, [open, activityUnread]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const activeArticles = useMemo(
    () => (tab === 'activity' ? [] : groups[tab]),
    [groups, tab]
  );

  const tabUnread = useMemo(() => {
    if (tab === 'activity') {
      return activityNotifications.filter((notification) => !notification.read).length;
    }
    return activeArticles.filter((article) => isUnread(article.slug)).length;
  }, [tab, activityNotifications, activeArticles, isUnread]);

  const loading = tab === 'activity' ? activityLoading : bulletinLoading;

  const handleMarkAllRead = () => {
    if (tab === 'activity') {
      void markAllActivityRead();
      return;
    }
    void markAllRead();
  };

  const subtitle =
    tab === 'activity' ? t('notifications.subtitleActivity') : t('notifications.subtitle');

  return (
    <>
      <div className="relative shrink-0">
        <HudIconButton
          accent="cyan"
          size="md"
          onClick={() => setOpen(true)}
          aria-label={t('notifications.openAria')}
          aria-expanded={open}
          title={t('notifications.openAria')}
        >
          <BellIcon />
        </HudIconButton>
        {totalUnread > 0 && (
          <span
            className="absolute -top-1 -right-1 min-w-[1.1rem] h-[1.1rem] px-1 rounded-full bg-purple-500 text-white text-[9px] font-bold leading-[1.1rem] text-center shadow-[0_0_10px_rgba(168,85,247,0.45)] pointer-events-none"
            aria-hidden
          >
            {totalUnread > 9 ? '9+' : totalUnread}
          </span>
        )}
      </div>

      <ModalPortal>
        <AnimatePresence>
          {open && (
            <div className="mcm-modal-shell mcm-settings-modal-shell items-center justify-center p-3 sm:p-4">
              <motion.button
                type="button"
                aria-label={t('ui.common.close')}
                className="mcm-modal-overlay"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setOpen(false)}
              />
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-label={t('notifications.title')}
                initial={{ opacity: 0, scale: 0.96, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.98, y: 6 }}
                transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                className="mcm-modal-panel relative w-full sm:max-w-md flex flex-col rounded-2xl border border-cyan-500/25 bg-[#0a0f1e]/98 shadow-[0_0_48px_rgba(34,211,238,0.12)] max-h-[min(80vh,640px)]"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="shrink-0 flex items-center justify-between gap-3 px-4 sm:px-5 pt-4 pb-2">
                  <h2 className="font-display text-base font-bold text-white flex items-center gap-2 min-w-0">
                    <BellIcon />
                    <span className="truncate">{t('notifications.title')}</span>
                    {totalUnread > 0 && (
                      <span className="text-[10px] font-mono text-purple-300 bg-purple-500/15 border border-purple-400/30 rounded-full px-2 py-0.5">
                        {totalUnread}
                      </span>
                    )}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="w-8 h-8 shrink-0 rounded-lg border border-white/10 text-slate-400 hover:text-white hover:border-white/25 transition-colors"
                    aria-label={t('ui.common.close')}
                  >
                    ×
                  </button>
                </div>

                <p className="shrink-0 px-4 sm:px-5 pb-2 text-[10px] sm:text-xs text-slate-500 leading-snug">
                  {subtitle}
                </p>

                <div
                  className="shrink-0 flex rounded-xl bg-black/40 border border-white/10 p-1 gap-1 mx-4 sm:mx-5 mb-3"
                  role="tablist"
                >
                  {TABS.map((item) => {
                    const count =
                      item.id === 'activity'
                        ? activityNotifications.filter((n) => !n.read).length
                        : groups[item.id as BulletinNotificationTab].filter((article) =>
                            isUnread(article.slug)
                          ).length;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="tab"
                        aria-selected={tab === item.id}
                        onClick={() => setTab(item.id)}
                        className={`flex-1 min-w-0 rounded-lg py-1.5 sm:py-2 px-1 text-center transition-colors relative ${
                          tab === item.id
                            ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                            : 'text-slate-500 hover:text-slate-300 border border-transparent'
                        }`}
                      >
                        <span className="block text-sm leading-none mb-0.5" aria-hidden>
                          {item.icon}
                        </span>
                        <span className="block text-[9px] sm:text-[10px] font-semibold leading-tight truncate px-0.5">
                          {t(item.labelKey)}
                        </span>
                        {count > 0 && (
                          <span className="absolute top-1 right-1 min-w-[0.85rem] h-[0.85rem] px-0.5 rounded-full bg-purple-500 text-white text-[8px] font-bold leading-[0.85rem]">
                            {count > 9 ? '9+' : count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {tabUnread > 0 && (
                  <div className="shrink-0 px-4 sm:px-5 pb-2">
                    <Button variant="ghost" size="sm" className="!py-1 !text-xs" onClick={handleMarkAllRead}>
                      {t('notifications.markAllRead')}
                    </Button>
                  </div>
                )}

                <div className="mcm-modal-panel-scroll flex-1 min-h-0 px-3 sm:px-4 pb-4" role="tabpanel">
                  {loading ? (
                    <p className="text-sm text-slate-500 px-2 py-6 text-center">
                      {tab === 'activity' ? t('notifications.loading') : t('notifications.loadingBulletin')}
                    </p>
                  ) : tab === 'activity' ? (
                    activityNotifications.length === 0 ? (
                      <div className="px-2 py-8 text-center">
                        <p className="text-3xl mb-3" aria-hidden>
                          👤
                        </p>
                        <p className="text-sm text-slate-400">{t('notifications.empty.activity')}</p>
                      </div>
                    ) : (
                      <>
                        {tabUnread > 0 && (
                          <p className="text-[10px] text-slate-500 px-1 pb-2">
                            {t('notifications.unreadInTab', { count: tabUnread })}
                          </p>
                        )}
                        <ul className="space-y-2">
                          {activityNotifications.map((notification) => (
                            <UserNotificationItem
                              key={notification.id}
                              notification={notification}
                              unread={!notification.read}
                              onRead={() => handleActivityRead(notification)}
                            />
                          ))}
                        </ul>
                      </>
                    )
                  ) : activeArticles.length === 0 ? (
                    <div className="px-2 py-8 text-center">
                      <p className="text-3xl mb-3" aria-hidden>
                        {TABS.find((item) => item.id === tab)?.icon}
                      </p>
                      <p className="text-sm text-slate-400">{t(`notifications.empty.${tab}`)}</p>
                    </div>
                  ) : (
                    <>
                      {tabUnread > 0 && (
                        <p className="text-[10px] text-slate-500 px-1 pb-2">
                          {t('notifications.unreadInTab', { count: tabUnread })}
                        </p>
                      )}
                      <ul className="space-y-2">
                        {activeArticles.map((article) => (
                          <BulletinNotificationItem
                            key={article.id}
                            article={article}
                            unread={isUnread(article.slug)}
                            onOpen={() => markRead(article.slug)}
                          />
                        ))}
                      </ul>
                    </>
                  )}
                </div>

                <div className="shrink-0 border-t border-white/10 px-4 sm:px-5 py-3">
                  {tab !== 'activity' && (
                    <a
                      href={mediaUrl(MEDIA_NEWS_PATH)}
                      className="text-xs text-cyan-400 hover:text-cyan-300 transition-colors no-underline"
                    >
                      {t('notifications.viewBulletin')} →
                    </a>
                  )}
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </ModalPortal>
    </>
  );
};
