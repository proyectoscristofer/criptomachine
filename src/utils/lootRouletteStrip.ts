import { getBoxCardIcon } from '../config/boxCardAssets';
import { getFragmentCardImageById } from '../config/fragmentCardAssets';
import type { LootRouletteRewardDef } from '../config/lootRoulette';
import { rollLootReward } from '../config/lootRoulette';
import { getMachineImage } from '../config/machineLines';
import {
  ROULETTE_STRIP_LENGTH,
  ROULETTE_WIN_INDEX,
  calcRouletteTranslateX,
} from './boxRoulette';

export interface LootRouletteStripItem {
  id: string;
  label: string;
  tier: LootRouletteRewardDef['tier'];
  kind: LootRouletteRewardDef['kind'];
  imageSrc: string;
  line: LootRouletteRewardDef['line'];
}

export { ROULETTE_WIN_INDEX, calcRouletteTranslateX };
export { ROULETTE_ITEM_STRIDE, ROULETTE_ITEM_WIDTH_PX } from './boxRoulette';

function pickDecoy(pool: LootRouletteRewardDef[]): LootRouletteRewardDef {
  return rollLootReward(pool);
}

export function getLootRewardImage(reward: Pick<LootRouletteRewardDef, 'kind' | 'fragmentId' | 'boxLine' | 'machineType' | 'line'>): string {
  if (reward.kind === 'fragment' && reward.fragmentId) {
    return getFragmentCardImageById(reward.fragmentId);
  }
  if (reward.kind === 'box' && reward.boxLine) {
    return getBoxCardIcon(reward.boxLine);
  }
  if (reward.kind === 'machine' && reward.machineType) {
    return getMachineImage(reward.machineType) ?? getBoxCardIcon(reward.line);
  }
  return getBoxCardIcon(reward.line);
}

export function toStripItem(reward: LootRouletteRewardDef): LootRouletteStripItem {
  return {
    id: reward.id,
    label: reward.label,
    tier: reward.tier,
    kind: reward.kind,
    imageSrc: getLootRewardImage(reward),
    line: reward.line,
  };
}

export function buildLootRouletteStrip(
  pool: LootRouletteRewardDef[],
  winner: LootRouletteRewardDef,
  length = ROULETTE_STRIP_LENGTH,
  winIndex = ROULETTE_WIN_INDEX
): LootRouletteStripItem[] {
  const items: LootRouletteStripItem[] = [];
  for (let i = 0; i < length; i++) {
    if (i === winIndex) {
      items.push(toStripItem(winner));
    } else {
      items.push(toStripItem(pickDecoy(pool)));
    }
  }
  return items;
}
