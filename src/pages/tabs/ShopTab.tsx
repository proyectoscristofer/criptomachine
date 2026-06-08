import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { Badge } from '../../components/ui/Badge';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { ShopMachineCard, type ShopMachineConfig } from '../../components/ShopMachineCard';
import { ShopMachineDetailModal } from '../../components/ShopMachineDetailModal';
import { SurpriseBoxCard } from '../../components/SurpriseBoxCard';
import { MetaBotCard } from '../../components/MetaBotCard';
import {
  OpenSurpriseBoxModal,
  type BoxRevealState,
} from '../../components/OpenSurpriseBoxModal';
import { cloudFunctionsService } from '../../services/cloudFunctionsService';
import { useToast } from '../../context/ToastContext';
import { useSound } from '../../context/SoundContext';
import { MACHINE_CONFIGS } from '../../config/machines';
import { SURPRISE_BOXES, type BoxBulkQuantity, type BoxRollResult } from '../../config/fragments';
import type { MachineLine } from '../../config/machineLines';
import { translateServerMessage } from '../../utils/translateServerMessage';
import { canAddMachineToFarm } from '../../config/farmSlots';
import type { User, MachineType } from '../../types';
import {
  clearStoredReferralNickname,
  getPendingReferralNickname,
} from '../../utils/referralStorage';

const GAME_URL = 'https://criptomachine.com';

interface ShopTabProps {
  userData: User | null;
  farmProduction?: number;
  farmMachineCount?: number;
}

const SHOP_CATALOG: (Omit<ShopMachineConfig, 'price' | 'production' | 'energyCost' | 'description'> & {
  descKey: string;
})[] = [
  {
    type: 'Spark-V1',
    tag: 'SPARK',
    descKey: 'shop.catalog.sparkV1',
    featured: true,
  },
  {
    type: 'Andromeda-V0',
    tag: 'ANDROMEDA',
    descKey: 'shop.catalog.andromedaV0',
    featured: false,
  },
  {
    type: 'Nebula-V1',
    tag: 'NEBULA SERIES',
    descKey: 'shop.catalog.nebulaV1',
    featured: false,
  },
  {
    type: 'TitanGrid-V1',
    tag: 'TITAN-GRID',
    descKey: 'shop.catalog.titanGridV1',
    featured: false,
  },
  {
    type: 'VoidRunner-V1',
    tag: 'VOID-RUNNER',
    descKey: 'shop.catalog.voidRunnerV1',
    featured: false,
  },
  {
    type: 'GenesisPrime-V1',
    tag: 'GENESIS-PRIME',
    descKey: 'shop.catalog.genesisPrimeV1',
    featured: false,
  },
];

const ShopTab: React.FC<ShopTabProps> = ({
  userData,
  farmProduction = 0,
  farmMachineCount = 0,
}) => {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);
  const [metaBotLoading, setMetaBotLoading] = useState(false);
  const [metaBotToggleLoading, setMetaBotToggleLoading] = useState(false);
  const [boxLoadingLine, setBoxLoadingLine] = useState<MachineLine | null>(null);
  const [boxReveal, setBoxReveal] = useState<BoxRevealState | null>(null);
  const [selected, setSelected] = useState<ShopMachineConfig | null>(null);
  const { showToast } = useToast();
  const { play } = useSound();

  const shopMachines = useMemo<ShopMachineConfig[]>(
    () =>
      SHOP_CATALOG.map((entry) => {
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
      }),
    [t]
  );

  const referralNickname = userData?.nickname?.trim();
  const hasReferralLink = Boolean(referralNickname);

  const referralFromUrl = getPendingReferralNickname(referralNickname);

  const farmHasSpace = canAddMachineToFarm(
    farmMachineCount,
    userData?.farmExtraSlots ?? 0
  );

  const handleBuy = async (machineType: MachineType) => {
    if (!farmHasSpace) {
      showToast(t('farm.slots.full'), 'error');
      return;
    }
    setLoading(true);
    try {
      const result = await cloudFunctionsService.buyAsic(machineType, referralFromUrl);
      if (result.success) {
        if (referralFromUrl) clearStoredReferralNickname();
        void play('purchase');
        setSelected(null);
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
      if (result.success && result.data?.rolls) {
        const box = SURPRISE_BOXES.find((b) => b.line === line);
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
      setBoxLoadingLine(null);
    }
  };

  const referralLink = hasReferralLink
    ? `${GAME_URL}?ref=${encodeURIComponent(referralNickname!)}`
    : '';
  const selectedCanAfford =
    selected != null && (userData?.balance ?? 0) >= selected.price;

  return (
    <div className="space-y-8">
      <SectionHeader
        title={t('shop.title')}
        subtitle={t('shop.subtitle')}
      />

      <Card className="border-purple-500/20" glow="purple">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h3 className="font-display font-bold text-white mb-1">{t('shop.referralTitle')}</h3>
            <p className="text-slate-400 text-sm max-w-lg">{t('shop.referralBody')}</p>
          </div>
          <Badge variant="purple">{t('shop.referralBadge')}</Badge>
        </div>
        {hasReferralLink ? (
          <div className="mt-4 flex flex-col sm:flex-row gap-2">
            <input
              readOnly
              value={referralLink}
              className="flex-1 font-mono text-xs sm:text-sm bg-black/40 border border-cyan-500/20 rounded-xl px-4 py-3 text-cyan-300/90"
            />
            <Button
              variant="ghost"
              size="md"
              onClick={() => {
                navigator.clipboard.writeText(referralLink);
                showToast(t('shop.linkCopied'), 'success');
              }}
            >
              {t('shop.copyLink')}
            </Button>
          </div>
        ) : (
          <p className="mt-4 text-sm text-slate-500">{t('shop.referralNoNickname')}</p>
        )}
      </Card>

      <div className="mcm-shop-grid grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-5 items-stretch">
        {shopMachines.map((machine) => {
          const canAfford =
            farmHasSpace && (userData?.balance ?? 0) >= machine.price;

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

      <SectionHeader
        title={t('shop.surpriseBoxesTitle')}
        subtitle={t('shop.surpriseBoxesSubtitle')}
      />

      <div className="mcm-shop-grid grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 items-stretch">
        {SURPRISE_BOXES.map((box) => (
            <SurpriseBoxCard
              key={box.line}
              box={box}
              balance={userData?.balance ?? 0}
              loading={boxLoadingLine === box.line}
              onBuy={(quantity) => handleBuyBox(box.line, quantity)}
            />
        ))}
      </div>

      <ShopMachineDetailModal
        machine={selected}
        canAfford={selectedCanAfford}
        balance={userData?.balance ?? 0}
        loading={loading}
        onBuy={handleBuy}
        onClose={() => setSelected(null)}
      />

      <OpenSurpriseBoxModal reveal={boxReveal} onClose={() => setBoxReveal(null)} />
    </div>
  );
};

export default ShopTab;
