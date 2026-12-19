import React, { useMemo, useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  getFarmSlotCapacity,
} from '../../config/farmSlots';
import { FarmEmptySlotCard } from '../../components/FarmEmptySlotCard';
import { FarmSlotPurchaseCard } from '../../components/FarmSlotPurchaseCard';
import { useTranslation } from 'react-i18next';
import { MachineCard } from '../../components/MachineCard';
import { MachineDetailModal } from '../../components/MachineDetailModal';
import { SellMachineModal } from '../../components/SellMachineModal';
import { TransferMachineModal } from '../../components/TransferMachineModal';
import { suggestMarketplacePrice } from '../../utils/marketplacePricing';
import { FarmActionBar } from '../../components/farm/FarmActionBar';
import { PayEnergyModal } from '../../components/PayEnergyModal';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { useFarmActionBarHost } from '../../context/FarmActionBarHostContext';
import { useDeviceMode } from '../../hooks/useDeviceMode';
import { useFarmCardSize } from '../../hooks/useFarmCardSize';
import { useFarmGridLayout } from '../../hooks/useFarmGridLayout';
import { EmptyState } from '../../components/ui/EmptyState';
import { cloudFunctionsService } from '../../services/cloudFunctionsService';
import { useToast } from '../../context/ToastContext';
import { useSound } from '../../context/SoundContext';
import type { SoundId } from '../../audio/techSounds';
import { VisitFarmPanel } from '../../components/farm/VisitFarmPanel';
import { VisitedFarmView } from '../../components/farm/VisitedFarmView';
import { translateServerMessage } from '../../utils/translateServerMessage';
import type { ASIC, Farm, PublicFarmData, User } from '../../types';
import {
  getMachinesNeedingRepair,
  getMachinesNeedingResume,
  getQuickAccessPrimaryAction,
  type FarmQuickAccessAction,
} from '../../utils/farmQuickAccess';
import { estimateEnergyPayment } from '../../utils/energyPaymentEstimate';
import { getEffectiveDisasterEnergyMultiplier } from '../../utils/disasterEffects';
import { useActiveDisaster } from '../../hooks/useActiveDisaster';

interface FarmTabProps {
  farmData: Farm | null;
  userData: User | null;
  externalVisitNickname?: string | null;
  onExternalVisitConsumed?: () => void;
  farmMode?: 'play' | 'editor';
  onRegisterPublishHandler?: (handler: (() => void) | null) => void;
}

const FarmTab: React.FC<FarmTabProps> = ({
  farmData,
  userData,
  externalVisitNickname,
  onExternalVisitConsumed,
}) => {
  const [loading, setLoading] = useState(false);
  const [metaBotLoading, setMetaBotLoading] = useState(false);
  const [metaBotToggleLoading, setMetaBotToggleLoading] = useState(false);
  const [slotLoading, setSlotLoading] = useState(false);
  const [selectedMachine, setSelectedMachine] = useState<ASIC | null>(null);
  const [machineToSell, setMachineToSell] = useState<ASIC | null>(null);
  const [machineToTransfer, setMachineToTransfer] = useState<ASIC | null>(null);
  const [selling, setSelling] = useState(false);
  const [systemSelling, setSystemSelling] = useState(false);
  const [transferring, setTransferring] = useState(false);
  const [visitLoading, setVisitLoading] = useState(false);
  const [visitedFarm, setVisitedFarm] = useState<PublicFarmData | null>(null);
  const [payEnergyRequest, setPayEnergyRequest] = useState<{ asicIds?: string[] } | null>(null);
  const activeDisaster = useActiveDisaster();
  const { t } = useTranslation();
  const { showToast } = useToast();
  const { play } = useSound();
  const farmGrid = useFarmGridLayout();
  const { isSmartphone } = useDeviceMode();
  const { isCompact: compactFarmCards } = useFarmCardSize();
  const actionBarHost = useFarmActionBarHost();

  const sellBreakdown = useMemo(
    () => (machineToSell ? suggestMarketplacePrice(machineToSell) : null),
    [machineToSell]
  );

  const quickAccessAction = useMemo(
    () => getQuickAccessPrimaryAction(farmData?.asics ?? []),
    [farmData?.asics]
  );

  const quickAccessUi = useMemo((): {
    variant: 'danger' | 'primary';
    label: string;
    sound: SoundId;
  } | null => {
    if (!quickAccessAction) return null;
    const map: Record<
      FarmQuickAccessAction,
      { variant: 'danger' | 'primary'; labelKey: string; sound: SoundId }
    > = {
      repair: { variant: 'danger', labelKey: 'machine.card.repair', sound: 'repair' },
      resume: { variant: 'primary', labelKey: 'machine.card.resumeMining', sound: 'click' },
    };
    const cfg = map[quickAccessAction];
    return { variant: cfg.variant, label: t(cfg.labelKey), sound: cfg.sound };
  }, [quickAccessAction, t]);

  const runAction = async (
    action: () => Promise<{
      success: boolean;
      message: string;
      error?: string;
      data?: { totalRewards?: number };
    }>,
    soundOnSuccess: SoundId
  ) => {
    setLoading(true);
    try {
      const result = await action();
      if (result.success) {
        void play(soundOnSuccess);
        const extra =
          result.data?.totalRewards != null ? ` (+${result.data.totalRewards} MCM)` : '';
        showToast(`${translateServerMessage(result.message)}${extra}`, 'success');
      } else {
        void play('error');
        showToast(translateServerMessage(result.error || result.message), 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  const energyMultiplier = useMemo(
    () =>
      getEffectiveDisasterEnergyMultiplier(
        activeDisaster,
        userData?.blizzardShieldUntil,
        Date.now()
      ),
    [activeDisaster, userData?.blizzardShieldUntil]
  );

  const payEnergyEstimate = useMemo(() => {
    if (!payEnergyRequest || !farmData) return null;
    return estimateEnergyPayment(farmData.asics, payEnergyRequest.asicIds, {
      coupons: userData?.coupons ?? 0,
      energyMultiplier,
    });
  }, [payEnergyRequest, farmData, userData?.coupons, energyMultiplier]);

  const requestPayEnergy = (asicIds?: string[]) => {
    const coupons = userData?.coupons ?? 0;
    const isFarmWide = !asicIds?.length;

    if (isFarmWide && coupons > 0) {
      const estimate = estimateEnergyPayment(farmData?.asics ?? [], asicIds, {
        coupons,
        energyMultiplier,
      });
      if (!estimate) {
        void runAction(() => cloudFunctionsService.payEnergy(asicIds, false), 'click');
        return;
      }
      setPayEnergyRequest({ asicIds });
      return;
    }

    void runAction(() => cloudFunctionsService.payEnergy(asicIds, false), 'click');
  };

  const confirmPayEnergy = (useCoupons: boolean) => {
    const asicIds = payEnergyRequest?.asicIds;
    setPayEnergyRequest(null);
    void runAction(() => cloudFunctionsService.payEnergy(asicIds, useCoupons), 'click');
  };

  const selectedFromFarm =
    selectedMachine && farmData?.asics.find((a) => a.id === selectedMachine.id);

  const handleTransferConfirm = async (recipientEmail: string) => {
    if (!machineToTransfer) return;
    setTransferring(true);
    try {
      const result = await cloudFunctionsService.transferAsic(
        machineToTransfer.id,
        recipientEmail
      );
      if (result.success) {
        void play('claim');
        showToast(translateServerMessage(result.message), 'success');
        setMachineToTransfer(null);
      } else {
        void play('error');
        showToast(translateServerMessage(result.error || result.message), 'error');
      }
    } finally {
      setTransferring(false);
    }
  };

  const handleStoreToInventory = async (machine: ASIC) => {
    try {
      const result = await cloudFunctionsService.storeMachineInInventory(machine.id);
      if (result.success) {
        void play('click');
        setSelectedMachine(null);
      }
      showToast(
        translateServerMessage(result.success ? result.message : result.error || result.message),
        result.success ? 'success' : 'error'
      );
    } finally {
      /* no-op */
    }
  };

  const handleSellToSystem = async () => {
    if (!machineToSell) return;
    setSystemSelling(true);
    try {
      const result = await cloudFunctionsService.sellAsicToSystem(machineToSell.id);
      if (result.success) {
        void play('claim');
        showToast(translateServerMessage(result.message), 'success');
        setMachineToSell(null);
      } else {
        void play('error');
        showToast(translateServerMessage(result.error || result.message), 'error');
      }
    } finally {
      setSystemSelling(false);
    }
  };

  const handleQuickAccess = async () => {
    if (!farmData?.asics?.length) return;

    const toRepair = getMachinesNeedingRepair(farmData.asics);
    const toResume = getMachinesNeedingResume(farmData.asics);

    if (toRepair.length === 0 && toResume.length === 0) {
      showToast(t('farm.quickAccessNothing'), 'info');
      return;
    }

    setLoading(true);
    let repaired = 0;
    let resumed = 0;
    let lastError: string | null = null;

    try {
      for (const machine of toRepair) {
        const result = await cloudFunctionsService.repairAsic(machine.id);
        if (result.success) {
          repaired += 1;
        } else {
          lastError = translateServerMessage(result.error || result.message);
          break;
        }
      }

      if (!lastError) {
        for (const machine of toResume) {
          const result = await cloudFunctionsService.resumeMining(machine.id);
          if (result.success) {
            resumed += 1;
          } else {
            lastError = translateServerMessage(result.error || result.message);
            break;
          }
        }
      }

      if (lastError) {
        void play('error');
        const partial =
          repaired > 0 || resumed > 0
            ? ` ${t('farm.quickAccessPartial', { repaired, resumed })}`
            : '';
        showToast(`${lastError}${partial}`, 'error');
      } else if (repaired > 0 || resumed > 0) {
        void play('repair');
        showToast(t('farm.quickAccessDone', { repaired, resumed }), 'success');
      }
    } finally {
      setLoading(false);
    }
  };

  const asics = farmData?.asics ?? [];
  const extraSlots = userData?.farmExtraSlots ?? 0;
  const slotCapacity = getFarmSlotCapacity(extraSlots);
  const machineCount = asics.length;
  const emptySlotCount = Math.max(0, slotCapacity - machineCount);

  const handlePurchaseFarmSlot = async () => {
    setSlotLoading(true);
    try {
      const result = await cloudFunctionsService.purchaseFarmSlot();
      if (result.success) void play('purchase');
      showToast(
        translateServerMessage(result.success ? result.message : result.error || result.message),
        result.success ? 'success' : 'error'
      );
    } finally {
      setSlotLoading(false);
    }
  };

  const handleActivateMetaBot = async () => {
    setMetaBotLoading(true);
    try {
      const result = await cloudFunctionsService.purchaseMetaBot();
      if (result.success) {
        void play('purchase');
        void cloudFunctionsService.syncMetaBot();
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

  const handleVisitFarm = async (nickname: string) => {
    setVisitLoading(true);
    try {
      const result = await cloudFunctionsService.getPublicFarmByNickname(nickname);
      if (result.success && result.data) {
        setVisitedFarm(result.data as PublicFarmData);
      } else {
        setVisitedFarm(null);
        showToast(translateServerMessage(result.error || result.message), 'error');
      }
    } finally {
      setVisitLoading(false);
    }
  };

  const handleBackToOwnFarm = () => {
    setVisitedFarm(null);
  };

  useEffect(() => {
    if (!externalVisitNickname?.trim()) return;
    void handleVisitFarm(externalVisitNickname.trim()).finally(() => {
      onExternalVisitConsumed?.();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one-shot external visit trigger
  }, [externalVisitNickname]);

  const handleSellConfirm = async (askingPrice: number) => {
    if (!machineToSell) return;
    setSelling(true);
    try {
      const result = await cloudFunctionsService.listAsicForSale(machineToSell.id, askingPrice);
      if (result.success) {
        void play('claim');
        showToast(translateServerMessage(result.message), 'success');
        setMachineToSell(null);
      } else {
        void play('error');
        showToast(translateServerMessage(result.error || result.message), 'error');
      }
    } finally {
      setSelling(false);
    }
  };

  if (!farmData) {
    return (
      <>
        <VisitFarmPanel loading={visitLoading} onSearch={handleVisitFarm} />
        {visitedFarm ? (
          <VisitedFarmView farm={visitedFarm} />
        ) : (
          <EmptyState
            icon="🏭"
            title={t('farm.emptyTitle')}
            description={t('farm.emptyDescription')}
          />
        )}
      </>
    );
  }

  if (visitedFarm) {
    return (
      <>
        <VisitFarmPanel
          loading={visitLoading}
          visiting
          visitedNickname={visitedFarm.nickname}
          onSearch={handleVisitFarm}
          onBackToOwn={handleBackToOwnFarm}
        />
        <VisitedFarmView farm={visitedFarm} />
      </>
    );
  }

  const actionBar = (
    <FarmActionBar
      columns={farmGrid.columns}
      gap={farmGrid.gap}
      canIncrease={farmGrid.canIncrease}
      canDecrease={farmGrid.canDecrease}
      onIncreaseColumns={farmGrid.increaseColumns}
      onDecreaseColumns={farmGrid.decreaseColumns}
      onCycleGap={farmGrid.cycleGap}
      claimLabel={t('farm.claimAll')}
      payEnergyLabel={t('farm.payEnergy')}
      loading={loading}
      onClaimAll={() => runAction(() => cloudFunctionsService.claimRewards(), 'claim')}
      onPayEnergy={() => requestPayEnergy()}
      quickAccess={
        quickAccessUi
          ? {
              variant: quickAccessUi.variant,
              label: quickAccessUi.label,
              sound: quickAccessUi.sound,
              onClick: handleQuickAccess,
            }
          : null
      }
      metaBot={{
        totalProduction: farmData.totalProduction,
        metaBotExpiresAt: userData?.metaBotExpiresAt,
        metaBotEnabled: userData?.metaBotEnabled,
        metaBotLastRunAt: userData?.metaBotLastRunAt,
        loading: metaBotLoading,
        toggleLoading: metaBotToggleLoading,
        onActivate: handleActivateMetaBot,
        onToggleEnabled: handleToggleMetaBot,
      }}
    />
  );

  return (
    <>
      {actionBarHost && createPortal(actionBar, actionBarHost)}

      <VisitFarmPanel loading={visitLoading} onSearch={handleVisitFarm} />

      <SectionHeader
        title={t('farm.title')}
        subtitle={isSmartphone ? undefined : t('farm.subtitle')}
      />

      <div
        className={`mcm-farm-grid grid ${farmGrid.gapClass}${compactFarmCards ? ' mcm-farm-cards-compact' : ''}`}
        style={{ gridTemplateColumns: `repeat(${farmGrid.columns}, minmax(0, 1fr))` }}
      >
        {asics.map((machine) => (
          <MachineCard
            key={machine.id}
            machine={machine}
            loading={loading}
            onOpen={() => setSelectedMachine(machine)}
            onClaim={() =>
              runAction(() => cloudFunctionsService.claimRewards([machine.id]), 'claim')
            }
            onRepair={() => runAction(() => cloudFunctionsService.repairAsic(machine.id), 'repair')}
            onPayEnergy={() => requestPayEnergy([machine.id])}
            onResumeMining={() =>
              runAction(() => cloudFunctionsService.resumeMining(machine.id), 'click')
            }
          />
        ))}
        {Array.from({ length: emptySlotCount }, (_, i) => (
          <FarmEmptySlotCard key={`empty-slot-${i}`} />
        ))}
        <FarmSlotPurchaseCard
          extraSlotsPurchased={extraSlots}
          balance={userData?.balance ?? 0}
          loading={slotLoading}
          onPurchase={handlePurchaseFarmSlot}
        />
      </div>
      {machineCount === 0 && (
        <p className="text-center text-slate-500 text-sm mt-4">{t('farm.emptyDescription')}</p>
      )}

      <MachineDetailModal
        machine={selectedFromFarm ?? null}
        farmData={farmData}
        fragments={userData?.fragments}
        userBalance={userData?.balance}
        onClose={() => setSelectedMachine(null)}
        onEvolved={() => setSelectedMachine(null)}
        onSell={setMachineToSell}
        onTransfer={setMachineToTransfer}
        onStoreToInventory={(machine) => void handleStoreToInventory(machine)}
      />

      <SellMachineModal
        machine={machineToSell}
        breakdown={sellBreakdown}
        open={machineToSell !== null}
        loading={selling}
        systemSelling={systemSelling}
        onClose={() => setMachineToSell(null)}
        onConfirm={handleSellConfirm}
        onSellToSystem={handleSellToSystem}
      />

      <TransferMachineModal
        machine={machineToTransfer}
        senderBalance={userData?.balance ?? 0}
        open={machineToTransfer !== null}
        loading={transferring}
        onClose={() => setMachineToTransfer(null)}
        onConfirm={handleTransferConfirm}
      />

      <PayEnergyModal
        open={payEnergyRequest != null}
        estimate={payEnergyEstimate}
        couponsOwned={userData?.coupons ?? 0}
        balance={userData?.balance ?? 0}
        loading={loading}
        onClose={() => setPayEnergyRequest(null)}
        onPayWithCoupons={() => confirmPayEnergy(true)}
        onPayWithMcm={() => confirmPayEnergy(false)}
      />
    </>
  );
};

export default FarmTab;
