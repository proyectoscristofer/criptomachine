import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from './Button';
import { Badge } from './ui/Badge';
import { CardParticleField } from './effects/CardParticleField';
import { ContainedDisasterField } from './effects/ContainedDisasterField';
import { ModalPortal } from './ui/ModalPortal';
import { useSound } from '../context/SoundContext';
import { useMobileModal } from '../hooks/useMobileModal';
import {
  getShopExtra,
  type ShopExtraCardTheme,
  type ShopExtraId,
} from '../config/shopExtrasCatalog';

interface UseShopExtraModalProps {
  extraId: ShopExtraId | null;
  onClose: () => void;
}

type Stage = 'deploy' | 'active';

const TITLE_CLASS: Record<ShopExtraCardTheme, string> = {
  violet: 'text-violet-200',
  cyan: 'text-cyan-200',
  frost: 'text-sky-200',
  sand: 'text-amber-200',
};

const SHELL_CLASS: Record<ShopExtraCardTheme, string> = {
  violet: 'border-violet-500/30',
  cyan: 'border-cyan-500/30',
  frost: 'border-sky-400/30',
  sand: 'border-amber-500/30',
};

const ACTIVE_EFFECT_KEY: Record<ShopExtraId, string> = {
  storm_shield: 'inventory.consumables.stormShieldActive',
  tornado_shield: 'inventory.consumables.tornadoShieldActive',
  blizzard_shield: 'inventory.consumables.blizzardShieldActive',
  sandstorm_shield: 'inventory.consumables.sandstormShieldActive',
};

export const UseShopExtraModal: React.FC<UseShopExtraModalProps> = ({ extraId, onClose }) => {
  const { t } = useTranslation();
  const { play } = useSound();
  const isMobileModal = useMobileModal();
  const open = extraId != null;
  const [stage, setStage] = useState<Stage>('deploy');

  const extra = extraId ? getShopExtra(extraId) : null;
  const theme = extra?.cardTheme ?? 'violet';
  const glowRgb = extra?.glowRgb ?? '167, 139, 250';
  const particleColors = extra?.particleColors ?? (['#a78bfa', '#8b5cf6', '#c4b5fd'] as const);

  useEffect(() => {
    if (!open || !extraId) {
      setStage('deploy');
      return;
    }

    void play('success');
    setStage('deploy');

    const revealTimer = window.setTimeout(() => setStage('active'), 900);

    return () => {
      window.clearTimeout(revealTimer);
    };
  }, [open, extraId, play]);

  useEffect(() => {
    if (!open) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && stage === 'active') onClose();
    };

    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [open, stage, onClose]);

  if (!open || !extra) {
    return null;
  }

  const panelClassName = `mcm-modal-panel mcm-shop-extra-used-panel relative w-full sm:max-w-md rounded-none sm:rounded-2xl border bg-[#030712]/95 overflow-hidden shadow-[0_0_80px_rgba(var(--card-glow),0.3)] ${SHELL_CLASS[theme]}`;
  const panelStyle = { '--card-glow': glowRgb } as React.CSSProperties;
  const stopBubble = (e: React.MouseEvent) => e.stopPropagation();

  const panelBody = (
    <>
      {!isMobileModal && (
        <CardParticleField
          colors={particleColors}
          seed={`shop-extra-used-${extra.id}`}
          active
          density={18}
        />
      )}

      <div className="shrink-0 relative z-10 px-6 pt-6 pb-3 text-center">
        <Badge variant="cyan" className="mb-2">
          {t('modals.shopExtraUsed.badge')}
        </Badge>
        <h2 className={`font-display font-bold text-xl ${TITLE_CLASS[theme]}`}>
          {t(extra.titleKey)}
        </h2>
        {stage === 'deploy' && (
          <p className="text-slate-400 text-sm mt-1">{t('modals.shopExtraUsed.deploying')}</p>
        )}
      </div>

      <div className="shrink-0 flex justify-center items-center min-h-[220px] px-6 pb-2 relative z-10">
        <div className="relative w-[min(100%,240px)]">
          {stage === 'deploy' && (
            <div
              className="mcm-shop-extra-used-flash absolute inset-0 rounded-xl pointer-events-none"
              style={{ ['--flash-rgb' as string]: glowRgb }}
              aria-hidden
            />
          )}
          <div
            className={`relative rounded-xl overflow-hidden border border-white/15 shadow-[0_16px_48px_rgba(var(--card-glow),0.55)] aspect-[5/3] bg-[#030712] ${
              stage === 'deploy' ? 'mcm-shop-extra-used-deploy' : 'mcm-shop-extra-used-active'
            }`}
            style={panelStyle}
          >
            <img
              src={extra.imageSrc}
              alt=""
              className="absolute inset-0 z-0 h-full w-full object-cover object-center"
              draggable={false}
              aria-hidden
            />
            <ContainedDisasterField
              type={extra.disasterType}
              lite={false}
              mode="overlay"
              className="z-[1]"
            />
            {stage === 'active' && (
              <div
                className="absolute inset-0 z-[2] pointer-events-none mcm-shop-extra-used-shield-ring"
                style={{ ['--flash-rgb' as string]: glowRgb }}
                aria-hidden
              />
            )}
          </div>
        </div>
      </div>

      <AnimatePresence>
        {stage === 'active' && (
          <motion.div
            key="effects"
            className="relative z-10 px-6 pb-6"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
          >
            <p className="text-[11px] font-display uppercase tracking-wider text-emerald-300/90 text-center mb-3">
              {t('modals.shopExtraUsed.effectsHeading')}
            </p>
            <ul className="space-y-2 mb-5 text-left">
              <li className="flex gap-2 text-sm text-slate-200 leading-snug">
                <span className="text-emerald-400 shrink-0" aria-hidden>
                  ✓
                </span>
                <span>{t(extra.featureKeys[0])}</span>
              </li>
              <li className="flex gap-2 text-sm text-emerald-100/90 leading-snug">
                <span className="text-emerald-400 shrink-0" aria-hidden>
                  ✓
                </span>
                <span>{t(ACTIVE_EFFECT_KEY[extra.id])}</span>
              </li>
            </ul>
            <Button fullWidth onClick={onClose}>
              {t('modals.shopExtraUsed.continue')}
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );

  return (
    <ModalPortal>
      <AnimatePresence>
        {isMobileModal ? (
          <div className="mcm-modal-shell items-center justify-center p-0 sm:p-4">
            {stage === 'active' && (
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
              aria-labelledby="shop-extra-used-title"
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
            onClick={stage === 'active' ? onClose : undefined}
          >
            <motion.div
              className={panelClassName}
              style={panelStyle}
              initial={{ opacity: 0, y: 24, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.98 }}
              transition={{ type: 'spring', stiffness: 320, damping: 28 }}
              onClick={stopBubble}
              role="dialog"
              aria-modal="true"
              aria-labelledby="shop-extra-used-title"
            >
              {panelBody}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </ModalPortal>
  );
};
