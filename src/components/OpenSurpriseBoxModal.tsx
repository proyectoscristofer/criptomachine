import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from './Button';
import { Badge } from './ui/Badge';
import { CardParticleField } from './effects/CardParticleField';
import { getBoxCardIcon } from '../config/boxCardAssets';
import { getCardTheme } from '../config/machineCardThemes';
import { getFragmentCardImageById } from '../config/fragmentCardAssets';
import type { BoxRollResult } from '../config/fragments';
import type { MachineLine } from '../config/machineLines';
import { useSound } from '../context/SoundContext';
import { useMobileModal } from '../hooks/useMobileModal';
import { ModalPortal } from './ui/ModalPortal';

export interface BoxRevealState {
  line: MachineLine;
  boxName: string;
  quantity?: number;
  rolls: BoxRollResult[];
}

interface OpenSurpriseBoxModalProps {
  reveal: BoxRevealState | null;
  onClose: () => void;
}

type Stage = 'closed' | 'opening' | 'fragments';

const FRAGMENT_RARITY: Record<number, 'cyan' | 'purple' | 'amber'> = {
  1: 'cyan',
  2: 'cyan',
  3: 'purple',
  4: 'purple',
  5: 'amber',
};

function boxAnimClass(stage: Stage): string {
  if (stage === 'closed') return 'mcm-box-anim-shake';
  if (stage === 'opening') return 'mcm-box-anim-open';
  return '';
}

function FragmentCard({ roll, index, theme }: { roll: BoxRollResult; index: number; theme: ReturnType<typeof getCardTheme> }) {
  return (
    <div
      className="mcm-fragment-reveal-item mcm-fragment-pop-in relative shrink-0"
      style={{ animationDelay: `${Math.min(index * 0.05, 1.2)}s` }}
    >
      <div className="relative rounded-lg overflow-hidden border border-white/15 shadow-lg bg-black/40 h-full">
        <img
          src={getFragmentCardImageById(roll.fragmentId)}
          alt={roll.label}
          className="w-full aspect-[3/4] object-cover"
          draggable={false}
        />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent p-1.5 pt-6">
          <Badge variant={FRAGMENT_RARITY[roll.step] ?? 'cyan'} className="text-[7px] mb-0.5">
            EVO {roll.step}
          </Badge>
          <p className="text-[8px] sm:text-[9px] text-white font-display font-bold leading-tight line-clamp-2">
            {roll.label.split(' · ')[1] ?? roll.label}
          </p>
        </div>
      </div>
      <div
        className="mcm-fragment-flash absolute inset-0 rounded-lg pointer-events-none"
        style={{ ['--flash-rgb' as string]: theme.glowRgb, animationDelay: `${Math.min(index * 0.05, 1.2)}s` }}
        aria-hidden
      />
    </div>
  );
}

export const OpenSurpriseBoxModal: React.FC<OpenSurpriseBoxModalProps> = ({
  reveal,
  onClose,
}) => {
  const { t } = useTranslation();
  const open = reveal !== null;
  const [stage, setStage] = useState<Stage>('closed');
  const { play } = useSound();
  const isMobileModal = useMobileModal();

  const line = reveal?.line ?? 'andromeda';
  const theme = getCardTheme(0, 'active', line);
  const boxIcon = getBoxCardIcon(line);

  useEffect(() => {
    if (!open) {
      setStage('closed');
      return;
    }

    void play('fusion');
    setStage('closed');

    const t1 = window.setTimeout(() => setStage('opening'), 400);
    const t2 = window.setTimeout(() => setStage('fragments'), 1100);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [open, reveal?.line, play]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && stage === 'fragments') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [open, stage, onClose]);

  if (!open || !reveal) {
    return null;
  }

  const panelClassName =
    'mcm-modal-panel mcm-box-reveal-panel relative w-full sm:max-w-3xl rounded-none sm:rounded-2xl border border-white/10 bg-[#030712]/95 overflow-hidden shadow-[0_0_80px_rgba(var(--card-glow),0.25)]';
  const panelStyle = { '--card-glow': theme.glowRgb } as React.CSSProperties;
  const stopBubble = (e: React.MouseEvent) => e.stopPropagation();

  const stageSubtitle =
    stage !== 'fragments' ? t('modals.surpriseBox.opening') : null;

  const panelBody = (
    <>
      {!isMobileModal && (
        <CardParticleField
          colors={theme.particles}
          seed={`open-box-${line}`}
          active
          density={20}
        />
      )}

      <div className="shrink-0 relative z-10 px-6 pt-6 pb-3 text-center">
        <Badge variant="purple" className="mb-2">
          {reveal.quantity && reveal.quantity > 1
            ? t('modals.surpriseBox.boxesOpened', { count: reveal.quantity })
            : t('modals.surpriseBox.boxOpened')}
        </Badge>
        <h2 className={`font-display font-bold text-xl ${theme.title}`}>
          {reveal.quantity && reveal.quantity > 1
            ? `${reveal.quantity}× ${reveal.boxName}`
            : reveal.boxName}
        </h2>
        {stageSubtitle && (
          <p className="text-slate-400 text-sm mt-1">{stageSubtitle}</p>
        )}
      </div>

      <AnimatePresence mode="wait">
        {(stage === 'closed' || stage === 'opening') && (
          <motion.div
            key="box-stage"
            className="shrink-0 flex justify-center items-center min-h-[220px] px-6 pb-4"
            exit={{ opacity: 0, scale: isMobileModal ? 1 : 1.15 }}
            transition={{ duration: 0.35 }}
          >
            <div className="relative">
              {stage === 'opening' && (
                <div
                  className="mcm-box-open-flash absolute inset-0 rounded-full pointer-events-none"
                  style={{ ['--flash-rgb' as string]: theme.glowRgb }}
                  aria-hidden
                />
              )}
              <img
                src={boxIcon}
                alt=""
                className={`relative max-h-[190px] sm:max-h-[210px] w-auto object-contain drop-shadow-[0_16px_48px_rgba(var(--card-glow),0.7)] ${boxAnimClass(stage)}`}
                style={panelStyle}
                draggable={false}
                aria-hidden
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {stage === 'fragments' && (
        <div className="mcm-modal-panel-scroll flex-1 min-h-0 relative z-10 px-4 sm:px-6 pb-6">
          <p className="text-center text-slate-400 text-sm mb-4">
            {t('modals.surpriseBox.obtained', { count: reveal.rolls.length })}
            {reveal.quantity && reveal.quantity > 1
              ? t('modals.surpriseBox.obtainedBulk', { boxes: reveal.quantity })
              : ''}
          </p>
          <div className="mcm-fragment-reveal-strip mb-5">
            {reveal.rolls.map((roll, i) => (
              <FragmentCard key={`${roll.fragmentId}-${i}`} roll={roll} index={i} theme={theme} />
            ))}
          </div>
          <Button fullWidth onClick={onClose}>
            {t('modals.surpriseBox.awesome')}
          </Button>
        </div>
      )}
    </>
  );

  return (
    <ModalPortal>
      <AnimatePresence>
        {isMobileModal ? (
          <div className="mcm-modal-shell items-center justify-center p-0 sm:p-4">
            {stage === 'fragments' && (
              <button
                type="button"
                aria-label={t('ui.aria.close')}
                className="mcm-modal-overlay"
                onClick={onClose}
              />
            )}
            <div
              className={panelClassName}
              style={panelStyle}
              onClick={stopBubble}
              role="dialog"
              aria-modal="true"
            >
              {panelBody}
            </div>
          </div>
        ) : (
          <motion.div
            className="mcm-modal-shell items-center justify-center p-0 sm:p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={stage === 'fragments' ? onClose : undefined}
          >
            <motion.div
              className={panelClassName}
              style={panelStyle}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 16 }}
              transition={{ type: 'spring', stiffness: 320, damping: 28 }}
              onClick={stopBubble}
              role="dialog"
              aria-modal="true"
            >
              {panelBody}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </ModalPortal>
  );
};
