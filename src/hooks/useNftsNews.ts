import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { NftsNewsFeed } from '../services/nftsFeedService';
import { resolveNftsSiteLocale } from '../config/nftsSiteLocale';
import {
  fetchNftsNewsFeed,
  getBootstrapNftsFeed,
  getCachedNftsFeed,
  hasFreshNftsCache,
  subscribeNftsFeedCache,
} from '../services/nftsFeedService';

export function useNftsNews() {
  const { i18n } = useTranslation();
  const locale = resolveNftsSiteLocale(i18n.language);
  const [feed, setFeed] = useState<NftsNewsFeed>(() => getBootstrapNftsFeed(locale));
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(() => !hasFreshNftsCache());
  const [error, setError] = useState<string | null>(null);

  const syncFromCache = useCallback(() => {
    const cached = getCachedNftsFeed(locale);
    if (cached) {
      setFeed(cached);
      setLoading(false);
      setRefreshing(false);
    }
  }, [locale]);

  const load = useCallback(
    async (refresh = false) => {
      const cached = getCachedNftsFeed(locale);
      const hasRssArticles = (cached?.articles.filter((a) => !a.editorial).length ?? 0) > 0;

      if (!refresh && cached) {
        setFeed(cached);
        setLoading(false);
      }

      if (refresh) {
        setRefreshing(true);
      } else if (!hasRssArticles) {
        setLoading(true);
      } else if (!hasFreshNftsCache()) {
        setRefreshing(true);
      }

      setError(null);

      try {
        const data = await fetchNftsNewsFeed({
          refresh,
          force: refresh,
          language: locale,
        });
        setFeed(data);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        if (!getCachedNftsFeed(locale)) {
          setError(msg);
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [locale]
  );

  useEffect(() => {
    setFeed(getBootstrapNftsFeed(locale));
    syncFromCache();
    const unsub = subscribeNftsFeedCache(syncFromCache);
    void load(false);
    const id = window.setInterval(() => void load(false), 20 * 60 * 1000);
    return () => {
      unsub();
      window.clearInterval(id);
    };
  }, [load, locale, syncFromCache]);

  const refresh = useCallback(() => {
    void load(true);
  }, [load]);

  return { feed, loading, error, refresh, refreshing };
}
