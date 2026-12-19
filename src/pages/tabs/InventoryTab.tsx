import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../../components/Button';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { EmptyState } from '../../components/ui/EmptyState';
import { MachineCard } from '../../components/MachineCard';
import { OpenSurpriseBoxModal, type BoxRevealState } from '../../components/OpenSurpriseBoxModal';
import { getBoxCardBackground, getBoxCardIcon } from '../../config/boxCardAssets';
import { getCardTheme } from '../../config/machineCardThemes';
import { getSeriesMeta } from '../../config/machineLines';
import {
  BOX_BULK_QUANTITIES,
  SURPRISE_BOXES,
  type BoxBulkQuantity,
  type BoxRollResult,
} from '../../config/fragments';
import { canAddMachineToFarm } from '../../config/farmSlots';
import { cloudFunctionsService } from '../../services/cloudFunctionsService';
import { useToast } from '../../context/ToastContext';
import { useSound } from '../../context/SoundContext';
import { translateServerMessage } from '../../utils/translateServerMessage';
import { useActiveDisaster } from '../../hooks/useActiveDisaster';
import { useShopExtraActivation } from '../../context/ShopExtraActivationContext';
import { SHOP_EXTRAS, type ShopExtraId } from '../../config/shopExtrasCatalog';
import {
  getOwnedConsumableCount,
  ShopConsumableInventoryRow,
} from '../../components/ShopConsumableInventoryRow';
import type { Farm, User, UserInventory } from '../../types';
import type { MachineLine } from '../../config/machineLines';

interface InventoryTabProps {
  inventoryData: UserInventory | null;
  userData: User | null;
  farmData: Farm | null;
}

interface StoredBoxRow {
  line: MachineLine;
  count: number;
  name: string;
  price: number;
}

export const InventoryTab: React.FC<InventoryTabProps> = ({
  inventoryData,
  userData,
  farmData,
}) => {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const { showShopExtraActivation } = useShopExtraActivation();
  const { play } = useSound();
  const [deployingId, setDeployingId] = useState<string | null>(null);
  const [openingLine, setOpeningLine] = useState<MachineLine | null>(null);
  const [usingConsumableId, setUsingConsumableId] = useState<ShopExtraId | null>(null);
  const [boxReveal, setBoxReveal] = useState<BoxRevealState | null>(null);
  const activeDisaster = useActiveDisaster();
  const [openQty, setOpenQty] = useState<Record<string, BoxBulkQuantity>>({});

  const machines = inventoryData?.machines ?? [];
  const farmHasSpace = canAddMachineToFarm(
    farmData?.asics.length ?? 0,
    userData?.farmExtraSlots ?? 0
  );

  const storedBoxes = useMemo((): StoredBoxRow[] => {
    const counts = inventoryData?.unopenedBoxes ?? {};
    return SURPRISE_BOXES.filter((box) => (counts[box.line] ?? 0) > 0).map((box) => ({
      line: box.line,
      count: counts[box.line] ?? 0,
      name: box.name,
      price: box.price,
    }));
  }, [inventoryData?.unopenedBoxes]);

  const ownedExtras = SHOP_EXTRAS.filter(
    (extra) => (inventoryData?.consumables?.[extra.id] ?? 0) > 0
  );
  const consumableCount = getOwnedConsumableCount(inventoryData?.consumables);
  const isEmpty = machines.length === 0 && storedBoxes.length === 0 && consumableCount === 0;

  const getOpenQuantity = (line: MachineLine, max: number): BoxBulkQuantity => {
    const preferred = openQty[line] ?? 1;
    if (preferred <= max) return preferred;
    const allowed = BOX_BULK_QUANTITIES.filter((q) => q <= max);
    return allowed[allowed.length - 1] ?? 1;
  };

  const handleDeploy = async (asicId: string) => {
    if (!farmHasSpace) {
      showToast(t('farm.slots.full'), 'error');
      return;
    }
    setDeployingId(asicId);
    try {
      const result = await cloudFunctionsService.deployMachineFromInventory(asicId);
      if (result.success) void play('click');
      showToast(
        translateServerMessage(result.success ? result.message : result.error || result.message),
        result.success ? 'success' : 'error'
      );
    } finally {
      setDeployingId(null);
    }
  };

  const handleOpenBox = async (line: MachineLine, maxCount: number) => {
    const quantity = getOpenQuantity(line, maxCount);
    setOpeningLine(line);
    try {
      const result = await cloudFunctionsService.openSurpriseBox(line, quantity);
      if (result.success && result.data?.rolls) {
        const box = SURPRISE_BOXES.find((b) => b.line === line);
        void play('purchase');
        setBoxReveal({
          line,
          boxName: box?.name ?? t('shop.surpriseBox.defaultBoxName'),
          quantity: (result.data.quantity as number) ?? quantity,
          rolls: result.data.rolls as BoxRollResult[],
        });
      } else {
        showToast(
          translateServerMessage(
            result.error || result.message || t('errors.server.openBoxFailed')
          ),
          'error'
        );
      }
    } finally {
      setOpeningLine(null);
    }
  };

  const handleUseConsumable = async (extraId: ShopExtraId) => {
    setUsingConsumableId(extraId);
    try {
      const action =
        extraId === 'storm_shield'
          ? cloudFunctionsService.useStormShield
          : extraId === 'tornado_shield'
            ? cloudFunctionsService.useTornadoShield
            : extraId === 'blizzard_shield'
              ? cloudFunctionsService.useBlizzardShield
              : cloudFunctionsService.useSandstormShield;
      const result = await action();
      if (result.success) {
        showShopExtraActivation(extraId);
      }
      showToast(
        translateServerMessage(result.success ? result.message : result.error || result.message),
        result.success ? 'success' : 'error'
      );
    } finally {
      setUsingConsumableId(null);
    }
  };

  return (
    <>
      <SectionHeader
        title={t('inventory.title')}
        subtitle={t('inventory.subtitle')}
      />

      {isEmpty ? (
        <EmptyState
          icon="🎒"
          title={t('inventory.empty.title')}
          description={t('inventory.empty.body')}
        />
      ) : (
        <div className="space-y-8 max-w-5xl">
          {ownedExtras.length > 0 && (
            <section>
              <SectionHeader
                title={t('inventory.consumables.sectionTitle')}
                subtitle={t('inventory.consumables.sectionSubtitle')}
              />
              <div className="space-y-3">
                {ownedExtras.map((extra) => (
                  <ShopConsumableInventoryRow
                    key={extra.id}
                    extraId={extra.id}
                    count={inventoryData?.consumables?.[extra.id] ?? 0}
                    userData={userData}
                    activeDisaster={activeDisaster}
                    loading={usingConsumableId === extra.id}
                    onUse={() => void handleUseConsumable(extra.id)}
                  />
                ))}
              </div>
            </section>
          )}

          {machines.length > 0 && (
            <section>
              <SectionHeader
                title={t('inventory.machines.sectionTitle')}
                subtitle={t('inventory.machines.sectionSubtitle')}
              />
              <div className="mcm-shop-grid grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-5 items-stretch">
                {machines.map((machine) => (
                  <div key={machine.id} className="flex flex-col gap-2 h-full">
                    <MachineCard machine={machine} readOnly />
                    <Button
                      fullWidth
                      size="sm"
                      variant="primary"
                      loading={deployingId === machine.id}
                      disabled={!farmHasSpace}
                      onClick={() => void handleDeploy(machine.id)}
                    >
                      {t('inventory.machines.deploy')}
                    </Button>
                    {!farmHasSpace && (
                      <p className="text-[10px] text-slate-500 text-center leading-tight">
                        {t('inventory.machines.farmFullHint')}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {storedBoxes.length > 0 && (
            <section>
              <SectionHeader
                title={t('inventory.boxes.sectionTitle')}
                subtitle={t('inventory.boxes.sectionSubtitle')}
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {storedBoxes.map((row) => {
                  const theme = getCardTheme(0, 'active', row.line);
                  const meta = getSeriesMeta(row.line);
                  const qty = getOpenQuantity(row.line, row.count);
                  const qtyOptions = BOX_BULK_QUANTITIES.filter((q) => q <= row.count);

                  return (
                    <article
                      key={row.line}
                      className={`relative flex flex-col mcm-hud-card-shell overflow-hidden ${theme.shell}`}
                      style={{ '--card-glow': theme.glowRgb } as React.CSSProperties}
                    >
                      <div className="relative h-36 overflow-hidden">
                        <img
                          src={getBoxCardBackground(row.line)}
                          alt=""
                          className="absolute inset-0 w-full h-full object-cover"
                          draggable={false}
                          aria-hidden
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#030712] via-[#030712]/50 to-transparent" />
                        <img
                          src={getBoxCardIcon(row.line)}
                          alt=""
                          className="absolute bottom-3 left-1/2 -translate-x-1/2 h-16 w-auto drop-shadow-lg"
                          draggable={false}
                          aria-hidden
                        />
                        <span className="absolute top-3 right-3 rounded-full bg-black/70 border border-white/15 px-2.5 py-1 text-xs font-mono text-cyan-200">
                          ×{row.count}
                        </span>
                      </div>
                      <div className="p-4 flex flex-col gap-3 flex-1">
                        <div>
                          <p className="text-sm font-display font-bold text-white">{row.name}</p>
                          <p className="text-xs text-slate-400 mt-0.5">{meta.label}</p>
                        </div>
                        {qtyOptions.length > 1 && (
                          <div className="flex flex-wrap gap-1.5">
                            {qtyOptions.map((option) => (
                              <button
                                key={option}
                                type="button"
                                className={`rounded-lg px-2.5 py-1 text-xs font-mono border transition-colors ${
                                  qty === option
                                    ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-100'
                                    : 'border-white/10 text-slate-400 hover:border-white/20'
                                }`}
                                onClick={() =>
                                  setOpenQty((prev) => ({ ...prev, [row.line]: option }))
                                }
                              >
                                ×{option}
                              </button>
                            ))}
                          </div>
                        )}
                        <Button
                          fullWidth
                          variant="success"
                          loading={openingLine === row.line}
                          onClick={() => void handleOpenBox(row.line, row.count)}
                        >
                          {t('inventory.boxes.open', { count: qty })}
                        </Button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}

      <OpenSurpriseBoxModal reveal={boxReveal} onClose={() => setBoxReveal(null)} />
    </>
  );
};

export default InventoryTab;
