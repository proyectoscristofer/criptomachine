import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'framer-motion';
import { Button } from './Button';
import { Badge } from './ui/Badge';
import { CardParticleField } from './effects/CardParticleField';
import { MachineIcon } from './icons/MachineIcon';
import { getCardTheme } from '../config/machineCardThemes';
import { MachineHeroBackground } from './MachineHeroBackground';
import {
  getMachineImage,
  getMachineTierIndex,
  type MachineLine,
} from '../config/machineLines';
import { useSound } from '../context/SoundContext';
import { useMobileModal } from '../hooks/useMobileModal';
import { ModalPortal } from './ui/ModalPortal';

export interface EvolutionFusionState {
  fromType: string;
  toType: string;
  fromName: string;
  toName: string;
  line: MachineLine;
}

interface EvolutionFusionModalProps {
  fusion: EvolutionFusionState | null;
  onClose: () => void;
}

type Stage = 'merge' | 'burst' | 'reveal';

export const EvolutionFusionModal: React.FC<EvolutionFusionModalProps> = ({
  fusion,
  onClose,
}) => {
  const { t } = useTranslation();
  const open = fusion !== null;
  const [stage, setStage] = useState<Stage>('merge');
  const { play } = useSound();
  const isMobileModal = useMobileModal();

  const line = fusion?.line ?? 'andromeda';
  const toTier = fusion ? getMachineTierIndex(fusion.toType) : 1;
  const theme = getCardTheme(toTier, 'active', line);
  const fromImg = fusion ? getMachineImage(fusion.fromType) : null;
  const toImg = fusion ? getMachineImage(fusion.toType) : null;

  useEffect(() => {
    if (!open) {
      setStage('merge');
      return;
    }

    void play('evolution');
    setStage('merge');

    const t1 = window.setTimeout(() => setStage('burst'), 900);
    const t2 = window.setTimeout(() => {
      setStage('reveal');
      void play('success');
    }, 1600);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [open, fusion?.toType, play]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && stage === 'reveal') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose, stage]);

  const panelStyle = { '--card-glow': theme.glowRgb } as React.CSSProperties;

  return (
    <ModalPortal>
      <AnimatePresence>
        {open && fusion && (
          <div className="mcm-modal-shell mcm-fusion-modal-shell items-center justify-center p-3 sm:p-4">
            {isMobileModal ? (
              <button
                type="button"
                aria-label={t('ui.aria.close')}
                className={`mcm-modal-overlay bg-black/85${stage === 'reveal' ? '' : ' pointer-events-none'}`}
                onClick={onClose}
                tabIndex={stage === 'reveal' ? 0 : -1}
              />
            ) : (
              <motion.button
                type="button"
                aria-label={t('ui.aria.close')}
                className={`mcm-modal-overlay bg-black/85${stage === 'reveal' ? '' : ' pointer-events-none'}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={onClose}
                tabIndex={stage === 'reveal' ? 0 : -1}
              />
            )}

            {isMobileModal ? (
              <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="fusion-modal-title"
                className={`mcm-modal-panel mcm-fusion-modal-panel relative w-full sm:max-w-md rounded-2xl border overflow-hidden ${theme.shell}`}
                style={panelStyle}
                data-stage={stage}
              >
                <FusionPanelContent
                  fusion={fusion}
                  stage={stage}
                  theme={theme}
                  toTier={toTier}
                  fromImg={fromImg}
                  toImg={toImg}
                  isMobileModal={isMobileModal}
                  onClose={onClose}
                />
              </div>
            ) : (
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-labelledby="fusion-modal-title"
                className={`mcm-modal-panel mcm-fusion-modal-panel relative w-full sm:max-w-md rounded-2xl border overflow-hidden ${theme.shell}`}
                style={panelStyle}
                data-stage={stage}
                initial={{ opacity: 0, scale: 0.92, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 12 }}
                transition={{ type: 'spring', stiffness: 320, damping: 28 }}
              >
                <FusionPanelContent
                  fusion={fusion}
                  stage={stage}
                  theme={theme}
                  toTier={toTier}
                  fromImg={fromImg}
                  toImg={toImg}
                  isMobileModal={isMobileModal}
                  onClose={onClose}
                />
              </motion.div>
            )}
          </div>
        )}
      </AnimatePresence>
    </ModalPortal>
  );
};

function FusionPanelContent({
  fusion,
  stage,
  theme,
  toTier,
  fromImg,
  toImg,
  isMobileModal,
  onClose,
}: {
  fusion: EvolutionFusionState;
  stage: Stage;
  theme: ReturnType<typeof getCardTheme>;
  toTier: number;
  fromImg: string | null;
  toImg: string | null;
  isMobileModal: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();

  return (
    <>
      <div className={`mcm-fusion-hero relative h-52 sm:h-60 overflow-hidden ${theme.hero}`}>
        <MachineHeroBackground line={fusion.line} theme={theme} />
        {!isMobileModal && (
          <CardParticleField
            colors={theme.particles}
            seed={`evo-${fusion.toType}`}
            active
            density={stage === 'reveal' ? 42 : 28}
          />
        )}
        <div className={`absolute inset-0 mcm-card-grid tier-${toTier} opacity-[0.07]`} aria-hidden />
        <div
          className="mcm-fusion-glow absolute inset-0 pointer-events-none opacity-60"
          style={{
            background: `radial-gradient(circle at 50% 55%, rgba(${theme.glowRgb}, 0.35), transparent 62%)`,
          }}
          aria-hidden
        />

        <div className="mcm-fusion-stage absolute inset-0 flex items-center justify-center p-4">
          {(stage === 'merge' || stage === 'burst') && (
            <div className={`mcm-fusion-pair flex items-center justify-center gap-3 sm:gap-5 ${stage}`}>
              {[0, 1].map((i) => (
                <div
                  key={i}
                  className={`mcm-fusion-unit mcm-fusion-unit--${i === 0 ? 'left' : 'right'}`}
                >
                  {fromImg ? (
                    <img
                      src={fromImg}
                      alt=""
                      className="max-h-[8.5rem] sm:max-h-[10rem] w-auto object-contain drop-shadow-[0_8px_32px_rgba(var(--card-glow),0.6)]"
                      draggable={false}
                      aria-hidden
                    />
                  ) : (
                    <MachineIcon type={fusion.fromType} className="w-24 h-24 sm:w-28 sm:h-28" />
                  )}
                </div>
              ))}
              {stage === 'burst' && <div className="mcm-fusion-burst" aria-hidden />}
            </div>
          )}

          {stage === 'reveal' && (
            <div className="mcm-fusion-result flex flex-col items-center justify-center">
              <div
                className="mcm-fusion-result-glow absolute w-40 h-40 rounded-full blur-3xl opacity-50"
                style={{ background: `rgba(${theme.glowRgb}, 0.45)` }}
                aria-hidden
              />
              {toImg ? (
                <img
                  src={toImg}
                  alt=""
                  className="relative max-h-[10rem] sm:max-h-[11rem] w-auto object-contain drop-shadow-[0_16px_48px_rgba(var(--card-glow),0.75)] mcm-fusion-result-img"
                  draggable={false}
                  aria-hidden
                />
              ) : (
                <MachineIcon type={fusion.toType} className="relative w-32 h-32 sm:w-36 sm:h-36" />
              )}
            </div>
          )}
        </div>
      </div>

      <div className="p-5 sm:p-6 text-center bg-black/40 border-t border-white/10">
        <Badge variant="purple" className="mb-2">
          {t('modals.evolution.badge')}
        </Badge>
        <h2 id="fusion-modal-title" className={`font-display font-bold text-xl sm:text-2xl ${theme.title}`}>
          {stage === 'reveal' ? t('modals.evolution.completed') : t('modals.evolution.fusing')}
        </h2>
        <p className="text-slate-400 text-sm mt-1 mb-4">
          {stage === 'reveal'
            ? `${fusion.fromName} → ${fusion.toName}`
            : t('modals.evolution.unitsAndFragments')}
        </p>

        {stage === 'reveal' && (
          <>
            <p className={`font-display font-bold text-lg mb-1 ${theme.title}`}>{fusion.toName}</p>
            <p className="text-emerald-400 text-xs font-mono mb-4">
              {t('modals.evolution.productionBonus', { tier: toTier })}
            </p>
            <Button fullWidth variant="success" onClick={onClose}>
              {t('modals.evolution.incredible')}
            </Button>
          </>
        )}
      </div>
    </>
  );
}
