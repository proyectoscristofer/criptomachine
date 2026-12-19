import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { resolveBulletinLocale } from '../config/gameBulletinLocale';
import {
  fetchGameBulletinFeed,
  type GameBulletinFeed,
} from '../services/gameBulletinService';

interface UseGameBulletinResult {
  feed: GameBulletinFeed | null;
  loading: boolean;
  refresh: () => void;
}

export function useGameBulletin(): UseGameBulletinResult {
  const { i18n } = useTranslation();
  const locale = resolveBulletinLocale(i18n.language);
  const [feed, setFeed] = useState<GameBulletinFeed | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    setFeed(fetchGameBulletinFeed(locale));
    setLoading(false);
  }, [locale]);

  useEffect(() => {
    load();
  }, [load]);

  return { feed, loading, refresh: load };
}
