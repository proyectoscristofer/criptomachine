import type { ReactNode } from 'react';
import { farmTutorialIcon } from '../components/icons/FanCoolerIcon';

export type TutorialAreaId = 'farm' | 'shop' | 'fusion' | 'bank' | 'marketplace';

export interface AreaTutorialContent {
  icon: string | ReactNode;
  target: string;
}

export const AREA_TUTORIALS: Record<TutorialAreaId, AreaTutorialContent> = {
  bank: {
    icon: '💰',
    target: 'tab-bank',
  },
  shop: {
    icon: '🛒',
    target: 'tab-shop',
  },
  farm: {
    icon: farmTutorialIcon,
    target: 'tab-farm',
  },
  fusion: {
    icon: '⚡',
    target: 'tab-fusion',
  },
  marketplace: {
    icon: '🏪',
    target: 'tab-marketplace',
  },
};

export const ALL_TUTORIAL_AREAS: TutorialAreaId[] = [
  'bank',
  'shop',
  'farm',
  'fusion',
  'marketplace',
];
