import { useTranslation } from 'react-i18next';
import { gameUrl } from '../../config/siteUrls';
import {
  isInstalledPwa,
  isMobileDevice,
  allowsDesktopPlay,
} from '../../utils/mobilePwa';

export function LandingPlayButton({ className = '' }: { className?: string }) {
  const { t } = useTranslation();
  const href = gameUrl();

  let label = t('landing.playNow');
  if (isMobileDevice() && !isInstalledPwa()) {
    label = t('landing.installOrPlay');
  } else if (!allowsDesktopPlay() && isMobileDevice()) {
    label = t('landing.installOrPlay');
  }

  return (
    <a href={href} className={`mcm-landing-play-btn ${className}`.trim()}>
      {label}
    </a>
  );
}
