import type { ReactNode } from 'react';
import { farmTutorialIcon } from '../components/icons/FanCoolerIcon';

export type TutorialAreaId = 'farm' | 'shop' | 'fusion' | 'inventory' | 'bank' | 'marketplace' | 'jobs';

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
  inventory: {
    icon: '🎒',
    target: 'tab-inventory',
  },
  marketplace: {
    icon: '🏪',
    target: 'tab-marketplace',
  },
  jobs: {
    icon: '👷',
    target: 'tab-jobs',
  },
};

export const ALL_TUTORIAL_AREAS: TutorialAreaId[] = [
  'bank',
  'shop',
  'farm',
  'fusion',
  'inventory',
  'marketplace',
  'jobs',
];
