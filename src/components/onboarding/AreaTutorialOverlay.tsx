import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Button } from '../Button';
import { ModalPortal } from '../ui/ModalPortal';
import { TutorialSpotlight } from './TutorialSpotlight';
import { AREA_TUTORIALS, type TutorialAreaId } from '../../config/areaTutorials';
import { markAreaTutorialSeen } from '../../services/userProfileService';

interface AreaTutorialOverlayProps {
  areaId: TutorialAreaId | null;
  open: boolean;
  nickname?: string;
  uid?: string;
  onDismissed?: () => void;
}

export const AreaTutorialOverlay: React.FC<AreaTutorialOverlayProps> = ({
  areaId,
  open,
  nickname,
  uid,
  onDismissed,
}) => {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);

  if (!open || !areaId) return null;

  const content = AREA_TUTORIALS[areaId];

  const handleClose = async () => {
    setLoading(true);
    try {
      await markAreaTutorialSeen(areaId, uid);
      onDismissed?.();
    } finally {
      setLoading(false);
    }
  };

  return (
    <ModalPortal>
      <TutorialSpotlight targetId={content.target} active={open} />

      <div className="mcm-tutorial-shell fixed inset-0 z-[280] flex flex-col justify-end p-4 sm:p-6 pointer-events-none">
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby={`area-tutorial-${areaId}`}
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          className="mcm-tutorial-panel mcm-modal-panel relative w-full max-w-lg mx-auto mcm-glass rounded-2xl border border-purple-500/30 p-5 sm:p-6 shadow-[0_0_40px_rgba(168,85,247,0.2)] pointer-events-auto"
        >
          <p className="text-[10px] uppercase tracking-wider text-purple-400/90 font-semibold mb-3">
            {t('onboarding.tutorial.firstVisit', { area: t(`nav.tabs.${areaId}`) })}
          </p>

          <div className="text-5xl mb-3" aria-hidden>
            {content.icon}
          </div>
          <h2
            id={`area-tutorial-${areaId}`}
            className="font-display text-xl font-bold text-white mb-2"
          >
            {nickname ? t('onboarding.tutorial.greeting', { name: nickname }) : ''}
            {t(`onboarding.tutorial.areas.${areaId}.title`)}
          </h2>
          <p className="text-slate-400 text-sm leading-relaxed mb-5">
            {t(`onboarding.tutorial.areas.${areaId}.body`)}
          </p>

          <Button fullWidth size="lg" variant="primary" loading={loading} onClick={handleClose}>
            {t('onboarding.tutorial.understood')}
          </Button>
        </motion.div>
      </div>
    </ModalPortal>
  );
};
