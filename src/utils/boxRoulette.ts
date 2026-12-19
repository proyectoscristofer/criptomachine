import {
  getFragmentLabel,
  makeFragmentId,
  pickWeightedFragmentStep,
  SURPRISE_BOXES,
  type BoxRollResult,
  type FragmentStep,
  type SurpriseBoxConfig,
} from '../config/fragments';
import type { MachineLine } from '../config/machineLines';

export interface RouletteStripItem {
  fragmentId: BoxRollResult['fragmentId'];
  label: string;
  step: FragmentStep;
}

export const ROULETTE_STRIP_LENGTH = 56;
export const ROULETTE_WIN_INDEX = 44;
export const ROULETTE_ITEM_WIDTH_PX = 92;
export const ROULETTE_ITEM_GAP_PX = 8;
export const ROULETTE_ITEM_STRIDE = ROULETTE_ITEM_WIDTH_PX + ROULETTE_ITEM_GAP_PX;

/** Fragmento más raro de la tanda — el que muestra la ruleta. */
export function pickRouletteWinner(rolls: BoxRollResult[]): BoxRollResult {
  if (rolls.length === 0) {
    throw new Error('pickRouletteWinner: empty rolls');
  }
  return rolls.reduce((best, roll) => (roll.step > best.step ? roll : best), rolls[0]);
}

function rollDecoy(line: MachineLine, weights: SurpriseBoxConfig['weights']): RouletteStripItem {
  const step = pickWeightedFragmentStep(weights);
  const fragmentId = makeFragmentId(line, step);
  return { fragmentId, label: getFragmentLabel(fragmentId), step };
}

export function buildRouletteStrip(
  line: MachineLine,
  winner: BoxRollResult,
  weights: SurpriseBoxConfig['weights'],
  length = ROULETTE_STRIP_LENGTH,
  winIndex = ROULETTE_WIN_INDEX
): RouletteStripItem[] {
  const items: RouletteStripItem[] = [];
  for (let i = 0; i < length; i++) {
    if (i === winIndex) {
      items.push({
        fragmentId: winner.fragmentId,
        label: winner.label,
        step: winner.step,
      });
    } else {
      items.push(rollDecoy(line, weights));
    }
  }
  return items;
}

export function getBoxWeights(line: MachineLine): SurpriseBoxConfig['weights'] {
  const box = SURPRISE_BOXES.find((b) => b.line === line);
  return box?.weights ?? [40, 28, 18, 10, 4];
}

/** Posición final del carril para centrar el ítem ganador. */
export function calcRouletteTranslateX(
  containerWidth: number,
  winIndex: number,
  stride = ROULETTE_ITEM_STRIDE,
  itemWidth = ROULETTE_ITEM_WIDTH_PX
): number {
  const centerSlot = containerWidth / 2 - itemWidth / 2;
  return centerSlot - winIndex * stride;
}
