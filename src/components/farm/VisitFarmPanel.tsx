import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../Button';
import { Badge } from '../ui/Badge';

interface VisitFarmPanelProps {
  loading?: boolean;
  visiting?: boolean;
  visitedNickname?: string | null;
  onSearch: (nickname: string) => void;
  onBackToOwn?: () => void;
}

export const VisitFarmPanel: React.FC<VisitFarmPanelProps> = ({
  loading = false,
  visiting = false,
  visitedNickname,
  onSearch,
  onBackToOwn,
}) => {
  const { t } = useTranslation();
  const [nickname, setNickname] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nickname.trim();
    if (!trimmed || loading) return;
    onSearch(trimmed);
  };

  return (
    <div className="mb-6 rounded-2xl border border-cyan-500/20 bg-black/30 backdrop-blur-md p-4">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div>
          <h3 className="font-display text-sm font-semibold text-cyan-300 tracking-wide">
            {t('farm.visit.title')}
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">{t('farm.visit.subtitle')}</p>
        </div>
        {visiting && visitedNickname && (
          <Badge variant="purple">{visitedNickname}</Badge>
        )}
      </div>

      <form onSubmit={handleSubmit} className="flex flex-wrap gap-2">
        <input
          type="text"
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
          placeholder={t('farm.visit.placeholder')}
          maxLength={16}
          autoComplete="off"
          spellCheck={false}
          className="flex-1 min-w-[140px] rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500/50 focus:outline-none focus:ring-1 focus:ring-cyan-500/30"
        />
        <Button type="submit" size="sm" loading={loading} disabled={!nickname.trim()}>
          {t('farm.visit.search')}
        </Button>
        {visiting && onBackToOwn && (
          <Button type="button" variant="ghost" size="sm" onClick={onBackToOwn}>
            {t('farm.visit.backToOwn')}
          </Button>
        )}
      </form>
    </div>
  );
};
