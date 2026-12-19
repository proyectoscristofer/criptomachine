import { useTranslation } from 'react-i18next';
import { McmLogo } from '../branding/McmLogo';
import { bulletinHomeUrl } from '../../config/gameBulletin';

export function NewsLinkTrigger() {
  const { t } = useTranslation();

  return (
    <a
      href={bulletinHomeUrl()}
      className="mcm-manual-trigger flex flex-col items-center justify-center gap-0.5 shrink-0 self-center min-w-[2.25rem] text-slate-300 hover:text-cyan-300 transition-colors no-underline"
      aria-label={t('news.openAria')}
    >
      <span className="mcm-manual-trigger-icon w-9 h-9 rounded-lg mcm-glass border border-white/10 flex items-center justify-center transition-[color,border-color] [.mcm-manual-trigger:hover_&]:border-cyan-500/40 [.mcm-manual-trigger:hover_&]:text-cyan-300 overflow-hidden p-0.5">
        <McmLogo size={28} className="rounded-md" alt="" />
      </span>
      <span className="text-[8px] leading-none uppercase tracking-wide text-slate-500">
        {t('news.shortLabel')}
      </span>
    </a>
  );
}
