import { useTranslation } from 'react-i18next';
import { mediaUrl, MEDIA_NFTS_PATH } from '../../config/siteUrls';

export function NftsLinkTrigger() {
  const { t } = useTranslation();

  return (
    <a
      href={mediaUrl(MEDIA_NFTS_PATH)}
      className="mcm-manual-trigger flex flex-col items-center justify-center gap-0.5 shrink-0 self-center min-w-[2.25rem] text-slate-300 hover:text-violet-300 transition-colors no-underline"
      aria-label={t('nfts.openAria')}
    >
      <span className="mcm-manual-trigger-icon w-9 h-9 rounded-lg mcm-glass border border-white/10 flex items-center justify-center transition-[color,border-color] [.mcm-manual-trigger:hover_&]:border-violet-500/40 [.mcm-manual-trigger:hover_&]:text-violet-300">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" className="w-5 h-5" aria-hidden>
          <rect x="3" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" />
          <rect x="14" y="14" width="7" height="7" rx="1.5" />
        </svg>
      </span>
      <span className="text-[8px] leading-none uppercase tracking-wide text-slate-500">
        {t('nfts.shortLabel')}
      </span>
    </a>
  );
}
