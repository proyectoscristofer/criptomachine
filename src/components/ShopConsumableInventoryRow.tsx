import React from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from './Button';
import {
  getShopExtra,
  SHOP_EXTRAS,
  type ShopExtraCardTheme,
  type ShopExtraId,
} from '../config/shopExtrasCatalog';
import type { ActiveNaturalDisaster, User } from '../types';

const ROW_SHELL: Record<ShopExtraCardTheme, string> = {
  violet: 'border-violet-500/25 bg-violet-950/20',
  cyan: 'border-cyan-500/25 bg-cyan-950/20',
  frost: 'border-sky-400/25 bg-sky-950/20',
  sand: 'border-amber-500/25 bg-amber-950/20',
};

const ROW_TITLE: Record<ShopExtraCardTheme, string> = {
  violet: 'text-violet-200',
  cyan: 'text-cyan-200',
  frost: 'text-sky-200',
  sand: 'text-amber-200',
};

const INVENTORY_COPY: Record<
  ShopExtraId,
  {
    titleKey: string;
    hintKey: string;
    activeKey: string;
    waitKey: string;
    wrongKey: string;
    useKey: string;
    shieldUntilField: keyof Pick<
      User,
      'stormShieldUntil' | 'tornadoShieldUntil' | 'blizzardShieldUntil' | 'sandstormShieldUntil'
    >;
  }
> = {
  storm_shield: {
    titleKey: 'shop.extras.stormShield.title',
    hintKey: 'inventory.consumables.stormShieldHint',
    activeKey: 'inventory.consumables.stormShieldActive',
    waitKey: 'inventory.consumables.stormShieldWaitStorm',
    wrongKey: 'inventory.consumables.stormShieldWrongDisaster',
    useKey: 'inventory.consumables.useStormShield',
    shieldUntilField: 'stormShieldUntil',
  },
  tornado_shield: {
    titleKey: 'shop.extras.tornadoShield.title',
    hintKey: 'inventory.consumables.tornadoShieldHint',
    activeKey: 'inventory.consumables.tornadoShieldActive',
    waitKey: 'inventory.consumables.tornadoShieldWaitTornado',
    wrongKey: 'inventory.consumables.tornadoShieldWrongDisaster',
    useKey: 'inventory.consumables.useTornadoShield',
    shieldUntilField: 'tornadoShieldUntil',
  },
  blizzard_shield: {
    titleKey: 'shop.extras.blizzardShield.title',
    hintKey: 'inventory.consumables.blizzardShieldHint',
    activeKey: 'inventory.consumables.blizzardShieldActive',
    waitKey: 'inventory.consumables.blizzardShieldWaitBlizzard',
    wrongKey: 'inventory.consumables.blizzardShieldWrongDisaster',
    useKey: 'inventory.consumables.useBlizzardShield',
    shieldUntilField: 'blizzardShieldUntil',
  },
  sandstorm_shield: {
    titleKey: 'shop.extras.sandstormShield.title',
    hintKey: 'inventory.consumables.sandstormShieldHint',
    activeKey: 'inventory.consumables.sandstormShieldActive',
    waitKey: 'inventory.consumables.sandstormShieldWaitSandstorm',
    wrongKey: 'inventory.consumables.sandstormShieldWrongDisaster',
    useKey: 'inventory.consumables.useSandstormShield',
    shieldUntilField: 'sandstormShieldUntil',
  },
};

interface ShopConsumableInventoryRowProps {
  extraId: ShopExtraId;
  count: number;
  userData: User | null;
  activeDisaster: ActiveNaturalDisaster | null;
  loading: boolean;
  onUse: () => void;
}

export function getOwnedConsumableCount(
  consumables: Partial<Record<ShopExtraId, number>> | undefined
): number {
  return SHOP_EXTRAS.reduce((sum, extra) => sum + (consumables?.[extra.id] ?? 0), 0);
}

export const ShopConsumableInventoryRow: React.FC<ShopConsumableInventoryRowProps> = ({
  extraId,
  count,
  userData,
  activeDisaster,
  loading,
  onUse,
}) => {
  const { t } = useTranslation();
  const extra = getShopExtra(extraId);
  const copy = INVENTORY_COPY[extraId];
  const shieldActive = (userData?.[copy.shieldUntilField] ?? 0) > Date.now();
  const canUse =
    count > 0 && activeDisaster?.type === extra.disasterType && !shieldActive;
  const disabledReason = shieldActive
    ? null
    : count === 0
      ? null
      : activeDisaster == null
        ? t(copy.waitKey)
        : activeDisaster.type !== extra.disasterType
          ? t(copy.wrongKey)
          : null;

  return (
    <div
      className={`rounded-2xl border p-4 flex flex-col sm:flex-row gap-4 items-center ${ROW_SHELL[extra.cardTheme]}`}
    >
      <img
        src={extra.imageSrc}
        alt=""
        className="mcm-shop-extra-art w-24 h-24 object-contain shrink-0 rounded-md"
        aria-hidden
      />
      <div className="flex-1 min-w-0">
        <h3 className={`font-display ${ROW_TITLE[extra.cardTheme]}`}>{t(copy.titleKey)}</h3>
        <p className="text-xs text-slate-400 mt-1">{t(copy.hintKey)}</p>
        <p className="text-[11px] text-slate-500 mt-2">
          {t('inventory.consumables.owned', { count })}
          {shieldActive && (
            <span className="block text-emerald-400/90 mt-1">{t(copy.activeKey)}</span>
          )}
        </p>
      </div>
      <div className="flex flex-col items-stretch sm:items-end gap-2 shrink-0">
        <Button
          variant="primary"
          size="sm"
          loading={loading}
          disabled={!canUse || loading}
          onClick={onUse}
        >
          {t(copy.useKey)}
        </Button>
        {!canUse && disabledReason && (
          <p className="text-[10px] text-amber-400/90 text-center sm:text-right max-w-[220px] leading-snug">
            {disabledReason}
          </p>
        )}
      </div>
    </div>
  );
};
