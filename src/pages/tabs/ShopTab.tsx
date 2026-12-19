import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { ShopMachineCard, type ShopMachineConfig } from '../../components/ShopMachineCard';
import { ShopCategoryCard } from '../../components/ShopCategoryCard';
import { ShopMachineDetailModal } from '../../components/ShopMachineDetailModal';
import { SurpriseBoxCard } from '../../components/SurpriseBoxCard';
import { LootRouletteCard } from '../../components/LootRouletteCard';
import { MetaBotCard } from '../../components/MetaBotCard';
import { ShopExtraCard } from '../../components/ShopExtraCard';
import {
  OpenLootRouletteModal,
  type LootRevealState,
} from '../../components/OpenLootRouletteModal';
import { cloudFunctionsService } from '../../services/cloudFunctionsService';
import { useToast } from '../../context/ToastContext';
import { useSound } from '../../context/SoundContext';
import { MACHINE_CONFIGS } from '../../config/machines';
import {
  getSurpriseBoxCategoryPriceRange,
  getSurpriseBoxesByCategory,
  type BoxBulkQuantity,
} from '../../config/fragments';
import type { MachineLine } from '../../config/machineLines';
import {
  LOOT_ROULETTE_TIERS,
  type LootRouletteRewardDef,
} from '../../config/lootRoulette';
import {
  getShopCategory,
  SHOP_CATEGORIES,
  type ShopCategoryId,
  type ShopCatalogEntry,
} from '../../config/shopCatalog';
import { SHOP_EXTRAS, type ShopExtraId } from '../../config/shopExtrasCatalog';
import { translateServerMessage } from '../../utils/translateServerMessage';
import type { User, MachineType, UserInventory } from '../../types';
import {
  clearStoredReferralNickname,
  getPendingReferralNickname,
} from '../../utils/referralStorage';
import { REFERRAL_FIRST_PURCHASE_DISCOUNT_RATE } from '../../config/referrals';
import { Badge } from '../../components/ui/Badge';

interface ShopTabProps {
  userData: User | null;
  inventoryData?: UserInventory | null;
  farmProduction?: number;
  farmMachineCount?: number;
  onOpenInventory?: () => void;
}

function buildShopMachines(
  catalog: ShopCatalogEntry[],
  t: (key: string) => string
): ShopMachineConfig[] {
  return catalog.map((entry) => {
    const cfg = MACHINE_CONFIGS[entry.type];
    return {
      type: entry.type,
      tag: entry.tag,
      description: t(entry.descKey),
      featured: entry.featured,
      price: cfg.price,
      production: cfg.production,
      energyCost: cfg.energyCost,
    };
  });
}

const ShopTab: React.FC<ShopTabProps> = ({
  userData,
  inventoryData = null,
  farmProduction = 0,
  farmMachineCount: _farmMachineCount = 0,
  onOpenInventory,
}) => {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);
  const [metaBotLoading, setMetaBotLoading] = useState(false);
  const [metaBotToggleLoading, setMetaBotToggleLoading] = useState(false);
  const [boxLoadingLine, setBoxLoadingLine] = useState<MachineLine | null>(null);
  const [extraLoadingId, setExtraLoadingId] = useState<ShopExtraId | null>(null);
  const [lootSpinTierId, setLootSpinTierId] = useState<string | null>(null);
  const [lootReveal, setLootReveal] = useState<LootRevealState | null>(null);
  const [selected, setSelected] = useState<ShopMachineConfig | null>(null);
  const [activeCategory, setActiveCategory] = useState<ShopCategoryId | null>(null);
  const [activeBoxCategory, setActiveBoxCategory] = useState<ShopCategoryId | null>(null);
  const { showToast } = useToast();
  const { play } = useSound();

  const categoryDef = activeCategory ? getShopCategory(activeCategory) : null;
  const boxCategoryDef = activeBoxCategory ? getShopCategory(activeBoxCategory) : null;

  const shopMachines = useMemo(
    () => (categoryDef ? buildShopMachines(categoryDef.catalog, t) : []),
    [categoryDef, t]
  );

  const categoryBoxes = useMemo(
    () => (boxCategoryDef ? getSurpriseBoxesByCategory(boxCategoryDef.id) : []),
    [boxCategoryDef]
  );

  const boxCategoriesWithStock = useMemo(
    () =>
      SHOP_CATEGORIES.filter((category) => getSurpriseBoxesByCategory(category.id).length > 0),
    []
  );

  const referralFromUrl = getPendingReferralNickname(userData?.nickname?.trim());

  const hasFirstPurchaseDiscount =
    !!userData?.referralFirstPurchaseDiscountEligible &&
    !userData?.referralFirstPurchaseDiscountUsed &&
    _farmMachineCount === 0;

  const discountPercent = Math.round(REFERRAL_FIRST_PURCHASE_DISCOUNT_RATE * 100);

  const getDiscountedPrice = (price: number) =>
    hasFirstPurchaseDiscount
      ? Math.round(price * (1 - REFERRAL_FIRST_PURCHASE_DISCOUNT_RATE) * 100) / 100
      : price;

  const handleBuy = async (machineType: MachineType) => {
    setLoading(true);
    try {
      const result = await cloudFunctionsService.buyAsic(machineType, referralFromUrl);
      if (result.success) {
        if (referralFromUrl) clearStoredReferralNickname();
        void play('purchase');
        setSelected(null);
        if (result.data?.destination === 'inventory') {
          showToast(t('inventory.toast.machinePurchased'), 'success');
          return;
        }
      }
      showToast(
        translateServerMessage(result.success ? result.message : result.error || result.message),
        result.success ? 'success' : 'error'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleBuyMetaBot = async () => {
    setMetaBotLoading(true);
    try {
      const result = await cloudFunctionsService.purchaseMetaBot();
      if (result.success) {
        void play('purchase');
      }
      showToast(
        translateServerMessage(result.success ? result.message : result.error || result.message),
        result.success ? 'success' : 'error'
      );
    } finally {
      setMetaBotLoading(false);
    }
  };

  const handleToggleMetaBot = async (enabled: boolean) => {
    setMetaBotToggleLoading(true);
    try {
      const result = await cloudFunctionsService.setMetaBotEnabled(enabled);
      showToast(
        translateServerMessage(result.success ? result.message : result.error || result.message),
        result.success ? 'success' : 'error'
      );
    } finally {
      setMetaBotToggleLoading(false);
    }
  };

  const handleBuyBox = async (line: MachineLine, quantity: BoxBulkQuantity) => {
    setBoxLoadingLine(line);
    try {
      const result = await cloudFunctionsService.buySurpriseBox(line, quantity);
      if (result.success) {
        void play('purchase');
        showToast(t('inventory.toast.boxPurchasedShort'), 'success');
      } else {
        showToast(
          translateServerMessage(
            result.error || result.message || t('errors.server.buyBoxFailed')
          ),
          'error'
        );
      }
    } finally {
      setBoxLoadingLine(null);
    }
  };

  const handleBuyExtra = async (itemId: ShopExtraId) => {
    setExtraLoadingId(itemId);
    try {
      const result = await cloudFunctionsService.buyShopExtra(itemId);
      if (result.success) {
        void play('purchase');
        showToast(t('shop.extras.purchaseSuccess'), 'success');
        onOpenInventory?.();
      } else {
        showToast(
          translateServerMessage(
            result.error || result.message || t('errors.server.buyExtraFailed')
          ),
          'error'
        );
      }
    } finally {
      setExtraLoadingId(null);
    }
  };

  const handleLootSpin = async (tierId: string, tierName: string) => {
    setLootSpinTierId(tierId);
    try {
      const result = await cloudFunctionsService.buyLootRouletteSpin(tierId);
      if (result.success && result.data?.reward) {
        setLootReveal({
          tierId,
          tierName,
          reward: result.data.reward as LootRouletteRewardDef,
          boxRolls: result.data.boxRolls as LootRevealState['boxRolls'],
          asicId: result.data.asicId as string | undefined,
          machineType: result.data.machineType as LootRevealState['machineType'],
        });
      } else {
        showToast(
          translateServerMessage(
            result.error || result.message || t('errors.server.lootSpinFailed')
          ),
          'error'
        );
      }
    } finally {
      setLootSpinTierId(null);
    }
  };

  const selectedCanAfford =
    selected != null && (userData?.balance ?? 0) >= getDiscountedPrice(selected.price);

  const selectedDiscountedPrice = selected ? getDiscountedPrice(selected.price) : undefined;

  return (
    <div className="space-y-8">
      {hasFirstPurchaseDiscount && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 flex flex-wrap items-center gap-2">
          <Badge variant="green">{t('shop.firstPurchaseDiscountActive', { percent: discountPercent })}</Badge>
          <p className="text-xs text-emerald-100/90">{t('shop.firstPurchaseDiscountHint', { percent: discountPercent })}</p>
        </div>
      )}

      <SectionHeader
        title={t('shop.title')}
        subtitle={t('shop.subtitle')}
        action={
          activeCategory ? (
            <Button variant="ghost" size="sm" onClick={() => setActiveCategory(null)}>
              {t('shop.categories.back')}
            </Button>
          ) : undefined
        }
      />

      <SectionHeader
        title={t('shop.lootRoulette.sectionTitle')}
        subtitle={t('shop.lootRoulette.sectionSubtitle')}
      />

      <div className="mcm-shop-grid grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 items-stretch max-w-4xl">
        {LOOT_ROULETTE_TIERS.map((tier) => (
          <LootRouletteCard
            key={tier.id}
            tier={tier}
            balance={userData?.balance ?? 0}
            loading={lootSpinTierId === tier.id}
            onSpin={() => handleLootSpin(tier.id, t(tier.nameKey))}
          />
        ))}
      </div>

      {!activeCategory ? (
        <div className="mcm-shop-grid grid grid-cols-1 sm:grid-cols-2 gap-5 items-stretch max-w-3xl">
          {SHOP_CATEGORIES.map((category) => (
            <ShopCategoryCard
              key={category.id}
              category={category}
              itemCount={category.id === 'extras' ? SHOP_EXTRAS.length : undefined}
              priceRange={
                category.id === 'extras'
                  ? { min: 50, max: 50 }
                  : undefined
              }
              countKey={category.id === 'extras' ? 'shop.categories.extras.itemCount' : undefined}
              browseKey={category.id === 'extras' ? 'shop.categories.browseExtras' : undefined}
              onOpen={() => setActiveCategory(category.id)}
            />
          ))}
        </div>
      ) : (
        <>
          <SectionHeader
            title={t(categoryDef!.titleKey)}
            subtitle={t(categoryDef!.subtitleKey)}
          />

          {activeCategory === 'extras' ? (
            <div className="mcm-shop-grid grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch max-w-5xl">
              {SHOP_EXTRAS.map((extra) => (
                <ShopExtraCard
                  key={extra.id}
                  extra={extra}
                  balance={userData?.balance ?? 0}
                  owned={inventoryData?.consumables?.[extra.id] ?? 0}
                  loading={extraLoadingId === extra.id}
                  onBuy={() => void handleBuyExtra(extra.id)}
                />
              ))}
            </div>
          ) : shopMachines.length === 0 ? (
            <Card className="border-amber-500/20 max-w-xl">
              <div className="text-center py-8 px-4">
                <span className="text-4xl mb-3 block" aria-hidden>
                  {categoryDef!.icon}
                </span>
                <h3 className="font-display font-bold text-white text-lg mb-2">
                  {t('shop.categories.emptyTitle')}
                </h3>
                <p className="text-sm text-slate-400 leading-relaxed">
                  {t('shop.categories.emptyBody')}
                </p>
                <Button
                  variant="ghost"
                  size="sm"
                  className="mt-4"
                  onClick={() => setActiveCategory(null)}
                >
                  {t('shop.categories.back')}
                </Button>
              </div>
            </Card>
          ) : (
            <div className="mcm-shop-grid grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-5 items-stretch">
              {shopMachines.map((machine) => {
                const canAfford = (userData?.balance ?? 0) >= machine.price;

                return (
                  <ShopMachineCard
                    key={machine.type}
                    machine={machine}
                    canAfford={canAfford}
                    balance={userData?.balance ?? 0}
                    loading={loading}
                    onOpen={() => setSelected(machine)}
                    onBuy={() => handleBuy(machine.type)}
                  />
                );
              })}
            </div>
          )}
        </>
      )}

      <SectionHeader
        title={t('shop.surpriseBoxesTitle')}
        subtitle={t('shop.surpriseBoxesSubtitle')}
        action={
          activeBoxCategory ? (
            <Button variant="ghost" size="sm" onClick={() => setActiveBoxCategory(null)}>
              {t('shop.categories.back')}
            </Button>
          ) : undefined
        }
      />

      {!activeBoxCategory ? (
        <div className="mcm-shop-grid grid grid-cols-1 sm:grid-cols-2 gap-5 items-stretch max-w-3xl">
            {boxCategoriesWithStock.map((category) => (
              <ShopCategoryCard
                key={category.id}
                category={category}
                itemCount={getSurpriseBoxesByCategory(category.id).length}
                priceRange={getSurpriseBoxCategoryPriceRange(category.id)}
                countKey="shop.categories.surpriseBoxCount"
                browseKey="shop.categories.browseBoxes"
                onOpen={() => setActiveBoxCategory(category.id)}
              />
            ))}
        </div>
      ) : (
        <>
          <SectionHeader
            title={t(boxCategoryDef!.titleKey)}
            subtitle={t(boxCategoryDef!.subtitleKey)}
          />
          <div className="mcm-shop-grid grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 items-stretch">
            {categoryBoxes.map((box) => (
              <SurpriseBoxCard
                key={box.line}
                box={box}
                balance={userData?.balance ?? 0}
                loading={boxLoadingLine === box.line}
                onBuy={(quantity) => handleBuyBox(box.line, quantity)}
              />
            ))}
          </div>
        </>
      )}

      <SectionHeader title={t('shop.metaBot.sectionTitle')} subtitle={t('shop.metaBot.sectionSubtitle')} />

      <div className="mcm-shop-grid grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 items-stretch">
        <MetaBotCard
          totalProduction={farmProduction}
          metaBotExpiresAt={userData?.metaBotExpiresAt}
          metaBotEnabled={userData?.metaBotEnabled}
          loading={metaBotLoading}
          toggleLoading={metaBotToggleLoading}
          onPurchase={handleBuyMetaBot}
          onToggleEnabled={handleToggleMetaBot}
        />
      </div>

      <ShopMachineDetailModal
        machine={selected}
        canAfford={selectedCanAfford}
        balance={userData?.balance ?? 0}
        loading={loading}
        firstPurchaseDiscountActive={hasFirstPurchaseDiscount}
        discountedPrice={selectedDiscountedPrice}
        onBuy={handleBuy}
        onClose={() => setSelected(null)}
      />

      <OpenLootRouletteModal reveal={lootReveal} onClose={() => setLootReveal(null)} />
    </div>
  );
};

export default ShopTab;
