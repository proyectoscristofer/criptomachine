import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from './Button';
import { Badge } from './ui/Badge';
import { CardParticleField } from './effects/CardParticleField';
import { RewardRoulette } from './RewardRoulette';
import { getCardTheme } from '../config/machineCardThemes';
import { getFragmentCardImageById } from '../config/fragmentCardAssets';
import { getMachineDisplayName, getMachineImage } from '../config/machineLines';
import type { LootSpinClientResult } from '../config/lootRoulette';
import { getLootRouletteTier } from '../config/lootRoulette';
import type { BoxRollResult } from '../config/fragments';
import { buildLootRouletteStrip, getLootRewardImage } from '../utils/lootRouletteStrip';
import { useSound } from '../context/SoundContext';
import { useMobileModal } from '../hooks/useMobileModal';
import { ModalPortal } from './ui/ModalPortal';

export interface LootRevealState extends LootSpinClientResult {
  tierName: string;
}

interface OpenLootRouletteModalProps {
  reveal: LootRevealState | null;
  onClose: () => void;
}

type Stage = 'roulette' | 'result';

const FRAGMENT_RARITY: Record<number, 'cyan' | 'purple' | 'amber'> = {
  1: 'cyan',
  2: 'cyan',
  3: 'purple',
  4: 'purple',
  5: 'amber',
};

export const OpenLootRouletteModal: React.FC<OpenLootRouletteModalProps> = ({ reveal, onClose }) => {
  const { t } = useTranslation();
  const open = reveal !== null;
  const [stage, setStage] = useState<Stage>('roulette');
  const { play } = useSound();
  const isMobileModal = useMobileModal();

  const tier = reveal ? getLootRouletteTier(reveal.tierId) : null;
  const theme = getCardTheme(reveal?.reward.tier ? reveal.reward.tier - 1 : 4, 'active', reveal?.reward.line ?? 'andromeda');

  const stripItems = useMemo(() => {
    if (!reveal || !tier) return [];
    return buildLootRouletteStrip(tier.pool, reveal.reward);
  }, [reveal, tier]);

  const groupedBoxRolls = useMemo(() => {
    if (!reveal?.boxRolls?.length) return [];
    const map = new Map<string, { roll: BoxRollResult; count: number }>();
    for (const roll of reveal.boxRolls) {
      const existing = map.get(roll.fragmentId);
      if (existing) existing.count += 1;
      else map.set(roll.fragmentId, { roll: roll as BoxRollResult, count: 1 });
    }
    return [...map.values()].sort((a, b) => b.roll.step - a.roll.step);
  }, [reveal?.boxRolls]);

  useEffect(() => {
    if (!open) {
      setStage('roulette');
      return;
    }
    setStage('roulette');
    void play('fusion');
  }, [open, reveal?.reward.id, play]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && stage === 'result') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [open, stage, onClose]);

  if (!open || !reveal) return null;

  const panelClassName =
    'mcm-modal-panel mcm-box-reveal-panel relative w-full sm:max-w-3xl rounded-none sm:rounded-2xl border border-white/10 bg-[#030712]/95 overflow-hidden shadow-[0_0_80px_rgba(var(--card-glow),0.25)]';
  const panelStyle = { '--card-glow': theme.glowRgb } as React.CSSProperties;
  const stopBubble = (e: React.MouseEvent) => e.stopPropagation();

  const handleRouletteComplete = () => {
    setStage('result');
  };

  const reward = reveal.reward;
  const heroImage =
    (reward.kind === 'machine' && reward.machineType
      ? getMachineImage(reward.machineType)
      : getLootRewardImage(reward)) ?? getLootRewardImage(reward);

  const panelBody = (
    <>
      {!isMobileModal && (
        <CardParticleField colors={theme.particles} seed={`loot-spin-${reward.id}`} active density={22} />
      )}

      <div className="shrink-0 relative z-10 px-6 pt-6 pb-3 text-center">
        <Badge variant="amber" className="mb-2">
          {reveal.tierName}
        </Badge>
        <h2 className={`font-display font-bold text-xl ${theme.title}`}>
          {stage === 'roulette'
            ? t('modals.lootRoulette.spinning')
            : t('modals.lootRoulette.won')}
        </h2>
        {stage === 'roulette' && (
          <p className="text-slate-400 text-sm mt-1">{t('modals.surpriseBox.rouletteSpinning')}</p>
        )}
      </div>

      {stage === 'roulette' && stripItems.length > 0 && (
        <RewardRoulette
          items={stripItems}
          winnerId={reward.id}
          glowRgb={theme.glowRgb}
          winnerTier={reward.tier}
          winnerKind={reward.kind}
          onComplete={handleRouletteComplete}
        />
      )}

      {stage === 'result' && (
        <motion.div
          className="mcm-modal-panel-scroll flex-1 min-h-0 relative z-10 px-4 sm:px-6 pb-6"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="flex flex-col items-center mb-5">
            <motion.div
              className="relative w-36 sm:w-44 rounded-xl overflow-hidden border border-white/20 shadow-lg bg-black/40 mb-3"
              initial={{ scale: 0.7, rotate: -4 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 280, damping: 18, delay: 0.05 }}
            >
              <img
                src={heroImage}
                alt={reward.label}
                className={`w-full object-cover ${reward.kind === 'box' ? 'aspect-square p-3' : 'aspect-[3/4]'}`}
                draggable={false}
              />
              <span
                className="mcm-box-roulette__winner-burst absolute inset-0"
                aria-hidden
              />
            </motion.div>
            <Badge
              variant={
                reward.kind === 'machine' ? 'amber' : reward.kind === 'box' ? 'purple' : FRAGMENT_RARITY[reward.tier] ?? 'cyan'
              }
              className="mb-2"
            >
              {reward.kind === 'machine'
                ? t('modals.lootRoulette.kindMachine')
                : reward.kind === 'box'
                  ? t('modals.lootRoulette.kindBox')
                  : t('modals.lootRoulette.kindFragment')}
            </Badge>
            <p className="font-display font-bold text-white text-lg text-center">
              {reward.kind === 'machine' && reward.machineType
                ? getMachineDisplayName(reward.machineType)
                : reward.label}
            </p>
            {reward.kind === 'machine' && (
              <p className="text-sm text-slate-400 mt-1 text-center">{t('modals.lootRoulette.machineAdded')}</p>
            )}
            {reward.kind === 'box' && reveal.boxRolls && (
              <p className="text-sm text-slate-400 mt-1 text-center">
                {t('modals.lootRoulette.boxContents', { count: reveal.boxRolls.length })}
              </p>
            )}
          </div>

          {reward.kind === 'box' && groupedBoxRolls.length > 0 && (
            <div className="mcm-fragment-reveal-strip mb-5">
              {groupedBoxRolls.map(({ roll, count }) => (
                <div key={roll.fragmentId} className="mcm-fragment-reveal-item relative shrink-0">
                  <div className="relative rounded-lg overflow-hidden border border-white/15 bg-black/40">
                    <img
                      src={getFragmentCardImageById(roll.fragmentId)}
                      alt={roll.label}
                      className="w-full aspect-[3/4] object-cover"
                      draggable={false}
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 to-transparent p-1">
                      <Badge variant={FRAGMENT_RARITY[roll.step] ?? 'cyan'} className="text-[7px]">
                        EVO {roll.step} ×{count}
                      </Badge>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <Button fullWidth onClick={onClose}>
            {t('modals.surpriseBox.awesome')}
          </Button>
        </motion.div>
      )}
    </>
  );

  return (
    <ModalPortal>
      <AnimatePresence>
        {isMobileModal ? (
          <div className="mcm-modal-shell items-center justify-center p-0 sm:p-4">
            {stage === 'result' && (
              <button
                type="button"
                aria-label={t('ui.aria.close')}
                className="mcm-modal-overlay"
                onClick={onClose}
              />
            )}
            <div className={panelClassName} style={panelStyle} onClick={stopBubble} role="dialog" aria-modal="true">
              {panelBody}
            </div>
          </div>
        ) : (
          <motion.div
            className="mcm-modal-shell items-center justify-center p-0 sm:p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={stage === 'result' ? onClose : undefined}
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
