import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { CryptoNewsFeed } from '../types/news';
import { resolvePolkanNewsLocale } from '../config/polkanNewsLocale';
import { fetchCryptoNewsFeed } from '../services/newsFeedService';

interface UseCryptoNewsResult {
  feed: CryptoNewsFeed | null;
  loading: boolean;
  error: string | null;
  refresh: () => void;
}

export function useCryptoNews(): UseCryptoNewsResult {
  const { i18n } = useTranslation();
  const locale = resolvePolkanNewsLocale(i18n.language);
  const [feed, setFeed] = useState<CryptoNewsFeed | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (refresh = false) => {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchCryptoNewsFeed({
          refresh,
          force: refresh,
          language: locale,
        });
        setFeed(data);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        setError(msg);
      } finally {
        setLoading(false);
      }
    },
    [locale]
  );

  useEffect(() => {
    void load(false);
    const id = window.setInterval(() => void load(false), 15 * 60 * 1000);
    return () => window.clearInterval(id);
  }, [load]);

  const refresh = useCallback(() => {
    void load(true);
  }, [load]);

  return { feed, loading, error, refresh };
}
