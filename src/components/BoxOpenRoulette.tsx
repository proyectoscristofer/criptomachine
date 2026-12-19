import React, { useMemo } from 'react';
import { getFragmentCardImageById } from '../config/fragmentCardAssets';
import { getCardTheme } from '../config/machineCardThemes';
import type { BoxRollResult } from '../config/fragments';
import type { MachineLine } from '../config/machineLines';
import { buildRouletteStrip, getBoxWeights } from '../utils/boxRoulette';
import { RewardRoulette } from './RewardRoulette';

export interface BoxOpenRouletteProps {
  line: MachineLine;
  winner: BoxRollResult;
  onComplete: () => void;
}

export const BoxOpenRoulette: React.FC<BoxOpenRouletteProps> = ({ line, winner, onComplete }) => {
  const theme = getCardTheme(winner.step - 1, 'active', line);
  const weights = getBoxWeights(line);
  const fragmentItems = useMemo(
    () => buildRouletteStrip(line, winner, weights),
    [line, winner, weights]
  );

  const items = useMemo(
    () =>
      fragmentItems.map((item) => ({
        id: item.fragmentId,
        label: item.label,
        tier: item.step,
        kind: 'fragment' as const,
        imageSrc: getFragmentCardImageById(item.fragmentId),
        line,
      })),
    [fragmentItems, line]
  );

  return (
    <RewardRoulette
      items={items}
      winnerId={winner.fragmentId}
      glowRgb={theme.glowRgb}
      winnerTier={winner.step}
      winnerKind="fragment"
      onComplete={onComplete}
    />
  );
};
