import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { bulletinTagKeyForSlug } from '../config/gameBulletinUpdates';
import { resolveBulletinLocale } from '../config/gameBulletinLocale';
import {
  fetchGameBulletinFeed,
  type BulletinArticle,
} from '../services/gameBulletinService';
import {
  countUnreadBulletinSlugs,
  isBulletinSlugRead,
  markAllBulletinSlugsRead,
  markBulletinSlugRead,
} from '../utils/bulletinReadStorage';

export type BulletinNotificationTab = 'news' | 'updates' | 'fixes';

/** Solo se muestran entradas publicadas en los últimos 7 días. */
export const BULLETIN_NOTIFICATION_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export interface BulletinNotificationGroups {
  news: BulletinArticle[];
  updates: BulletinArticle[];
  fixes: BulletinArticle[];
}

function isRecentBulletinArticle(article: BulletinArticle, now = Date.now()): boolean {
  const publishedAt = Date.parse(article.publishedAt);
  if (Number.isNaN(publishedAt)) return false;
  return now - publishedAt <= BULLETIN_NOTIFICATION_MAX_AGE_MS;
}

function filterRecentArticles(articles: BulletinArticle[]): BulletinArticle[] {
  return articles.filter((article) => isRecentBulletinArticle(article));
}

function splitBulletinFeed(
  milestones: BulletinArticle[],
  patches: BulletinArticle[]
): BulletinNotificationGroups {
  const recentMilestones = filterRecentArticles(milestones);
  const recentPatches = filterRecentArticles(patches);

  const fixes = recentPatches.filter(
    (article) => bulletinTagKeyForSlug(article.slug) === 'news.tags.patch'
  );
  const patchUpdates = recentPatches.filter(
    (article) => bulletinTagKeyForSlug(article.slug) !== 'news.tags.patch'
  );

  return {
    news: recentMilestones,
    updates: patchUpdates,
    fixes,
  };
}

export function useBulletinNotifications() {
  const { i18n } = useTranslation();
  const locale = resolveBulletinLocale(i18n.language);
  const [loading, setLoading] = useState(true);
  const [groups, setGroups] = useState<BulletinNotificationGroups>({
    news: [],
    updates: [],
    fixes: [],
  });
  const [readVersion, setReadVersion] = useState(0);

  const reload = useCallback(() => {
    setLoading(true);
    const feed = fetchGameBulletinFeed(locale);
    setGroups(splitBulletinFeed(feed.milestones, feed.patches));
    setLoading(false);
  }, [locale]);

  useEffect(() => {
    reload();
  }, [reload]);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === 'mcm_bulletin_read_slugs') {
        setReadVersion((version) => version + 1);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const allSlugs = useMemo(
    () => [...groups.news, ...groups.updates, ...groups.fixes].map((article) => article.slug),
    [groups]
  );

  const unreadCount = useMemo(() => {
    void readVersion;
    return countUnreadBulletinSlugs(allSlugs);
  }, [allSlugs, readVersion]);

  const isUnread = useCallback(
    (slug: string) => {
      void readVersion;
      return !isBulletinSlugRead(slug);
    },
    [readVersion]
  );

  const markRead = useCallback((slug: string) => {
    markBulletinSlugRead(slug);
    setReadVersion((version) => version + 1);
  }, []);

  const markAllRead = useCallback(() => {
    markAllBulletinSlugsRead(allSlugs);
    setReadVersion((version) => version + 1);
  }, [allSlugs]);

  return {
    groups,
    loading,
    unreadCount,
    isUnread,
    markRead,
    markAllRead,
    refresh: reload,
  };
}
