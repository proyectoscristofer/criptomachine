import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { DisasterCountermeasureId, User } from '../../types';
import { useActiveDisaster } from '../../hooks/useActiveDisaster';
import { isLocalSession } from '../../config/devMode';
import {
  calcCountermeasureCost,
  canAffordCountermeasure,
  getCountermeasuresForDisaster,
  isInventoryCardCountermeasure,
  isShelterCountermeasure,
} from '../../config/disasterCountermeasures';
import { estimateCountermeasureBenefit } from '../../utils/disasterCountermeasureEstimates';
import { cloudFunctionsService } from '../../services/cloudFunctionsService';
import { useToast } from '../../context/ToastContext';
import { useShopExtraActivation } from '../../context/ShopExtraActivationContext';
import { shopExtraIdFromCountermeasure } from '../../config/shopExtrasCatalog';
import {
  getDevFarm,
  getDevInventorySnapshot,
  getDevUser,
  subscribeDevGame,
} from '../../dev/devGameStore';

function useCountermeasureUserData(): User | null {
  const [user, setUser] = useState<User | null>(() =>
    isLocalSession() ? getDevUser() : null
  );

  useEffect(() => {
    if (!isLocalSession()) return;
    const sync = () => setUser(getDevUser());
    sync();
    const unsub = subscribeDevGame(sync);
    return () => {
      unsub();
    };
  }, []);

  return user;
}

function formatCost(
  t: (key: string, opts?: Record<string, unknown>) => string,
  cost: ReturnType<typeof calcCountermeasureCost>
): string {
  if (cost.type === 'free') return t('disasters.countermeasures.costFree');
  if (cost.type === 'inventory') {
    const count = cost.inventoryCount ?? 0;
    return count > 0
      ? t('disasters.countermeasures.costInventoryOwned', { count })
      : t('disasters.countermeasures.costInventoryMissing');
  }
  if (cost.type === 'coupons') {
    return t('disasters.countermeasures.costCoupons', { count: cost.coupons });
  }
  return t('disasters.countermeasures.costMcm', { amount: cost.mcm });
}

function formatBenefit(
  t: (key: string, opts?: Record<string, unknown>) => string,
  id: DisasterCountermeasureId,
  disasterType: import('../../types').NaturalDisasterType,
  asics: import('../../types').ASIC[]
): string | null {
  const est = estimateCountermeasureBenefit(id, disasterType, asics);
  if (!est.show) return null;
  if (est.savingsMcm != null && est.savingsMcm > 0) {
    return t('disasters.countermeasures.estimatedSavings', { amount: est.savingsMcm });
  }
  if (est.hintKey) return t(est.hintKey);
  return null;
}

export const DisasterCountermeasuresPanel: React.FC = () => {
  const { t } = useTranslation();
  const disaster = useActiveDisaster();
  const userData = useCountermeasureUserData();
  const { showToast } = useToast();
  const { showShopExtraActivation } = useShopExtraActivation();
  const [loadingId, setLoadingId] = useState<DisasterCountermeasureId | null>(null);
  const [expanded, setExpanded] = useState(true);

  const [farmRevision, setFarmRevision] = useState(0);

  useEffect(() => {
    if (!isLocalSession()) return;
    const unsub = subscribeDevGame(() => setFarmRevision((v) => v + 1));
    return () => {
      unsub();
    };
  }, []);

  const asics = useMemo(
    () => (isLocalSession() ? getDevFarm().asics : []),
    [disaster?.countermeasure, disaster?.type, farmRevision]
  );

  const sandstormCardCount = useMemo(
    () =>
      isLocalSession()
        ? getDevInventorySnapshot().consumables?.sandstorm_shield ?? 0
        : 0,
    [disaster?.countermeasure, disaster?.type, farmRevision]
  );

  const stormCardCount = useMemo(
    () =>
      isLocalSession()
        ? getDevInventorySnapshot().consumables?.storm_shield ?? 0
        : 0,
    [disaster?.countermeasure, disaster?.type, farmRevision]
  );

  const tornadoCardCount = useMemo(
    () =>
      isLocalSession()
        ? getDevInventorySnapshot().consumables?.tornado_shield ?? 0
        : 0,
    [disaster?.countermeasure, disaster?.type, farmRevision]
  );

  const blizzardCardCount = useMemo(
    () =>
      isLocalSession()
        ? getDevInventorySnapshot().consumables?.blizzard_shield ?? 0
        : 0,
    [disaster?.countermeasure, disaster?.type, farmRevision]
  );

  const options = useMemo(() => {
    if (!disaster || !userData) return [];
    return getCountermeasuresForDisaster(disaster.type).map((def) => {
      const inventoryCount =
        def.id === 'sandstorm_use_card'
          ? sandstormCardCount
          : def.id === 'storm_use_card'
            ? stormCardCount
            : def.id === 'tornado_use_card'
              ? tornadoCardCount
              : def.id === 'blizzard_use_card'
                ? blizzardCardCount
                : 0;
      const cost = calcCountermeasureCost(def.id, asics, userData, inventoryCount);
      const benefit = formatBenefit(t, def.id, disaster.type, asics);
      return {
        ...def,
        cost,
        benefit,
        affordable: canAffordCountermeasure(cost, userData),
      };
    });
  }, [disaster, userData, asics, sandstormCardCount, stormCardCount, tornadoCardCount, blizzardCardCount, t]);

  if (!disaster || !isLocalSession() || !userData) return null;

  const now = Date.now();
  const activeId = disaster.countermeasure;
  const sandstormCardActive =
    disaster.type === 'sandstorm' && (userData.sandstormShieldUntil ?? 0) > now;
  const stormCardActive =
    disaster.type === 'storm' && (userData.stormShieldUntil ?? 0) > now;
  const tornadoCardActive =
    disaster.type === 'tornado' && (userData.tornadoShieldUntil ?? 0) > now;
  const blizzardCardActive =
    disaster.type === 'blizzard' && (userData.blizzardShieldUntil ?? 0) > now;
  const cardProtocolActive =
    sandstormCardActive ||
    stormCardActive ||
    tornadoCardActive ||
    blizzardCardActive ||
    isInventoryCardCountermeasure(activeId);
  const shelterProtocolActive = Boolean(activeId && isShelterCountermeasure(activeId));
  const protocolActive = cardProtocolActive || shelterProtocolActive;

  const activeLabel = cardProtocolActive
    ? activeId && isInventoryCardCountermeasure(activeId)
      ? t(`disasters.countermeasures.${activeId}.name` as 'disasters.countermeasures.blizzard_use_card.name')
      : sandstormCardActive
        ? t('disasters.countermeasures.sandstorm_use_card.name')
        : stormCardActive
          ? t('disasters.countermeasures.storm_use_card.name')
          : tornadoCardActive
            ? t('disasters.countermeasures.tornado_use_card.name')
            : t('disasters.countermeasures.blizzard_use_card.name')
    : activeId
      ? t(`disasters.countermeasures.${activeId}.name` as 'disasters.countermeasures.blizzard_use_card.name')
      : '';

  const upgradeCardOptions = shelterProtocolActive
    ? options.filter(({ id }) => isInventoryCardCountermeasure(id))
    : [];
  const selectableOptions = protocolActive
    ? upgradeCardOptions
    : options;

  const activate = async (id: DisasterCountermeasureId) => {
    setLoadingId(id);
    try {
      const result = await cloudFunctionsService.activateDisasterCountermeasure(id);
      if (result.success) {
        const extraId = shopExtraIdFromCountermeasure(id);
        if (extraId) showShopExtraActivation(extraId);
      }
      showToast(
        result.success ? result.message : result.error || result.message,
        result.success ? 'success' : 'error'
      );
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <div className="mcm-disaster-countermeasures border-t border-white/10">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="w-full flex items-center justify-center gap-2 py-1.5 px-4 text-[11px] font-display uppercase tracking-wider text-white/70 hover:text-white/90 transition-colors"
      >
        {t('disasters.countermeasures.title')}
        <span aria-hidden>{expanded ? '▾' : '▸'}</span>
      </button>

      {expanded && (
        <div className="px-3 pb-3 pt-1 grid gap-2 sm:grid-cols-2">
          <p className="sm:col-span-2 text-[10px] text-white/50 text-center px-2">
            {t('disasters.countermeasures.panelHint')}
          </p>
          {protocolActive && (
            <div className="sm:col-span-2 rounded-lg border border-emerald-500/30 bg-emerald-950/40 px-3 py-2 text-xs text-emerald-100">
              <span className="font-display font-bold uppercase tracking-wide">
                {t('disasters.countermeasures.activeLabel')}
              </span>
              {' — '}
              {activeLabel}
            </div>
          )}
          {selectableOptions.map(({ id, cost, benefit, affordable }) => (
              <div
                key={id}
                className="rounded-lg border border-white/15 bg-black/25 p-2.5 flex flex-col gap-2"
              >
                <div>
                  <p className="font-display text-xs font-bold text-white tracking-wide">
                    {t(`disasters.countermeasures.${id}.name`)}
                  </p>
                  <p className="text-[11px] text-white/65 mt-0.5 leading-snug">
                    {t(`disasters.countermeasures.${id}.desc`)}
                  </p>
                  {benefit && (
                    <p className="text-[10px] text-emerald-300/85 mt-1 font-mono leading-snug">
                      {benefit}
                    </p>
                  )}
                </div>
                <div className="flex items-center justify-between gap-2 mt-auto">
                  <span className="text-[10px] font-mono text-amber-200/90">
                    {formatCost(t, cost)}
                  </span>
                  <button
                    type="button"
                    disabled={!affordable || loadingId != null}
                    onClick={() => void activate(id)}
                    className="shrink-0 rounded-md px-2.5 py-1 text-[10px] font-display font-bold uppercase tracking-wide bg-cyan-500/25 hover:bg-cyan-500/40 text-cyan-100 border border-cyan-400/30 transition-colors disabled:opacity-40"
                  >
                    {loadingId === id ? '…' : t('disasters.countermeasures.activate')}
                  </button>
                </div>
              </div>
            ))}

          {!protocolActive && disaster.type === 'storm' && (
            <p className="sm:col-span-2 text-[10px] text-white/45 text-center">
              {t('disasters.countermeasures.stormDefaultHint')}
            </p>
          )}
          {!protocolActive && disaster.type === 'sandstorm' && (
            <p className="sm:col-span-2 text-[10px] text-white/45 text-center">
              {t('disasters.countermeasures.sandstormDefaultHint')}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
