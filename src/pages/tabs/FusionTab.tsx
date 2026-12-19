import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { Badge } from '../../components/ui/Badge';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { MachineImage } from '../../components/icons/MachineImage';
import {
  MACHINE_SERIES,
  getLegacyMapForLine,
  getEvolveMapForLine,
  getEvolutionTarget,
  getMachineDisplayName,
  getMachineLine,
} from '../../config/machineLines';
import {
  EvolutionFusionModal,
  type EvolutionFusionState,
} from '../../components/EvolutionFusionModal';
import { MACHINE_CONFIGS, calcEvolutionFuseCost } from '../../config/machines';
import {
  FRAGMENTS_REQUIRED_FOR_EVOLUTION,
  canAffordEvolution,
  getEvolutionFragmentLabel,
  getRequiredFragmentId,
  seriesUsesFragments,
} from '../../config/fragments';
import { FragmentInventory } from '../../components/FragmentInventory';
import { cloudFunctionsService } from '../../services/cloudFunctionsService';
import { useToast } from '../../context/ToastContext';
import { translateServerMessage } from '../../utils/translateServerMessage';
import { useSound } from '../../context/SoundContext';
import type { Farm, MachineType, User } from '../../types';

interface FusionTabProps {
  farmData: Farm | null;
  userData: User | null;
}

function countFusable(
  farm: Farm | null,
  tier: MachineType,
  legacyMap: Record<string, string>
): number {
  const legacyKeys = Object.entries(legacyMap)
    .filter(([, v]) => v === tier)
    .map(([k]) => k);
  const matchTypes = new Set<string>([tier, ...legacyKeys]);
  return farm?.asics?.filter((a) => matchTypes.has(a.type) && a.status === 'active').length ?? 0;
}

const FusionTab: React.FC<FusionTabProps> = ({ farmData, userData }) => {
  const [loading, setLoading] = useState(false);
  const [fusion, setFusion] = useState<EvolutionFusionState | null>(null);
  const { t } = useTranslation();
  const { showToast } = useToast();
  const { play } = useSound();

  const handleFuse = async (machineType: MachineType) => {
    setLoading(true);
    try {
      const result = await cloudFunctionsService.fuseMachines(machineType);
      if (result.success) {
        const toType = getEvolutionTarget(machineType);
        if (toType) {
          setFusion({
            fromType: machineType,
            toType,
            fromName: getMachineDisplayName(machineType),
            toName: getMachineDisplayName(toType),
            line: getMachineLine(machineType) ?? 'andromeda',
          });
        }
        void play('fusion');
      }
      if (!result.success) {
        showToast(translateServerMessage(result.error || result.message), 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-10">
      <EvolutionFusionModal fusion={fusion} onClose={() => setFusion(null)} />
      <SectionHeader
        title={t('fusion.title')}
        subtitle={t('fusion.subtitle')}
      />

      <FragmentInventory fragments={userData?.fragments} />

      {MACHINE_SERIES.map((meta) => {
        const evolveMap = getEvolveMapForLine(meta.line);
        const legacyMap = getLegacyMapForLine(meta.line);
        const recipes = meta.tiers
          .filter((t) => t in evolveMap)
          .map((from) => {
            const to = evolveMap[from]!;
            const fromCfg = MACHINE_CONFIGS[from];
            const toCfg = MACHINE_CONFIGS[to];
            return {
              from,
              to,
              prod: t('fusion.productionArrow', {
                from: fromCfg.production,
                to: toCfg.production,
                energy: toCfg.energyCost,
              }),
              owned: countFusable(farmData, from, legacyMap),
              fragId: getRequiredFragmentId(from),
              fragLabel: getEvolutionFragmentLabel(from),
              fragOwned: userData?.fragments?.[getRequiredFragmentId(from) ?? ''] ?? 0,
              evolutionCost: calcEvolutionFuseCost(toCfg.production),
            };
          });

        const glow =
          meta.generation === 1
            ? 'purple'
            : meta.generation === 2
              ? 'cyan'
              : meta.generation === 3
                ? 'purple'
                : 'cyan';

        const usesFragments = seriesUsesFragments(meta.line);

        return (
          <div key={meta.line} className="space-y-4">
            <Card glow={glow} className="text-center py-6">
              <Badge variant="neutral" className="mb-2">
                {t('fusion.gen', { n: meta.generation })}
              </Badge>
              <h3 className="font-display font-bold text-white text-lg mb-1">{meta.label}</h3>
              <div className="flex items-center justify-center gap-2 flex-wrap mb-3">
                {meta.tiers.map((tier, i) => (
                  <React.Fragment key={tier}>
                    <MachineImage type={tier} size="sm" />
                    {i < meta.tiers.length - 1 && (
                      <span className="text-slate-600 font-display text-lg">→</span>
                    )}
                  </React.Fragment>
                ))}
              </div>
              <p className="text-slate-400 text-sm">
                {t(`fusion.series.${meta.line}`, { defaultValue: meta.fusionSubtitle })}
              </p>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {recipes.map((r) => {
                const hasMachines = r.owned >= 2;
                const hasFragments = usesFragments
                  ? canAffordEvolution(userData?.fragments, r.from)
                  : true;
                const hasBalance = (userData?.balance ?? 0) >= r.evolutionCost;
                const canFuse = hasMachines && hasFragments && hasBalance;
                return (
                  <Card key={r.from} hover glow={canFuse ? 'cyan' : 'none'}>
                    <div className="flex justify-between items-start mb-4 gap-3">
                      <div className="flex items-center gap-2 flex-wrap">
                        <MachineImage type={r.from} size="md" />
                        <span className="text-cyan-400 text-xl">+</span>
                        <MachineImage type={r.from} size="md" />
                        <span className="text-purple-400 text-xl">→</span>
                        <MachineImage type={r.to} size="md" />
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <Badge variant={hasMachines ? 'green' : 'neutral'}>
                          {t('fusion.machinesCount', { owned: r.owned })}
                        </Badge>
                        {usesFragments ? (
                          <Badge variant={hasFragments ? 'green' : 'neutral'}>
                            {t('fusion.fragmentsCount', {
                              owned: r.fragOwned,
                              required: FRAGMENTS_REQUIRED_FOR_EVOLUTION,
                            })}
                          </Badge>
                        ) : (
                          <Badge variant="green">{t('fusion.noFragmentsRequired')}</Badge>
                        )}
                      </div>
                    </div>
                    <h4 className="font-display font-bold text-white text-lg mb-1">
                      {getMachineDisplayName(r.from)} → {getMachineDisplayName(r.to)}
                    </h4>
                    <p className="text-cyan-400 font-mono text-sm mb-1">{r.prod}</p>
                    <p className="text-slate-400 text-xs mb-1">
                      {usesFragments
                        ? t('fusion.requiresFragments', {
                            count: FRAGMENTS_REQUIRED_FOR_EVOLUTION,
                            fragment: r.fragLabel,
                          })
                        : t('fusion.noFragmentsRequired')}
                    </p>
                    <p className="text-amber-300/90 font-mono text-xs mb-4">
                      {t('fusion.evolutionCost', { cost: r.evolutionCost })}
                    </p>
                    <Button
                      fullWidth
                      variant={canFuse ? 'success' : 'ghost'}
                      disabled={!canFuse}
                      loading={loading}
                      onClick={() => handleFuse(r.from)}
                    >
                      {!hasMachines
                        ? t('fusion.needTwoActive')
                        : !hasFragments
                          ? t('fusion.missingFragments', {
                              count: FRAGMENTS_REQUIRED_FOR_EVOLUTION - r.fragOwned,
                            })
                          : !hasBalance
                            ? t('fusion.insufficientMcm', { cost: r.evolutionCost })
                            : t('fusion.evolve')}
                    </Button>
                  </Card>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default FusionTab;
