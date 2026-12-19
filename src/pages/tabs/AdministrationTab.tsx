import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from '../../components/Card';
import { Stat } from '../../components/Stat';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { ReferralProgramPanel } from '../../components/ReferralProgramPanel';
import { formatNationalityLabel } from '../../utils/formatNationality';
import { isMetaBotActive } from '../../config/metaBot';
import { getFarmSlotCapacity } from '../../config/farmSlots';
import type { Farm, User } from '../../types';

interface AdministrationTabProps {
  userData: User | null;
  farmData: Farm | null | undefined;
  onVisitReferralFarm?: (nickname: string) => void;
}

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 py-2 border-b border-white/5 last:border-0">
      <span className="text-slate-500 text-xs uppercase tracking-wide">{label}</span>
      <span className="text-white text-sm font-mono text-right break-all">{value}</span>
    </div>
  );
}

const AdministrationTab: React.FC<AdministrationTabProps> = ({
  userData,
  farmData,
  onVisitReferralFarm,
}) => {
  const { t } = useTranslation();

  const activeMachines = useMemo(
    () => farmData?.asics?.filter((a) => a.status === 'active').length ?? 0,
    [farmData?.asics]
  );
  const totalMachines = farmData?.asics?.length ?? 0;
  const totalProduction = farmData?.totalProduction ?? 0;
  const totalEnergy = farmData?.totalEnergyCost ?? 0;
  const netProduction = Math.max(0, Math.round((totalProduction - totalEnergy) * 100) / 100);
  const slotCapacity = getFarmSlotCapacity(userData?.farmExtraSlots ?? 0);
  const metaBotActive = isMetaBotActive(userData?.metaBotExpiresAt);

  return (
    <div className="space-y-8">
      <SectionHeader
        title={t('administration.title')}
        subtitle={t('administration.subtitle')}
      />

      <div>
        <h3 className="text-sm font-display font-bold text-white mb-3">
          {t('administration.productionSection')}
        </h3>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <Stat
            label={t('dashboard.totalProduction')}
            value={totalProduction}
            unit={t('dashboard.unitPerDay')}
            icon="📈"
            color="cyan"
          />
          <Stat
            label={t('dashboard.energyCost')}
            value={totalEnergy}
            unit={t('dashboard.unitPerDay')}
            icon="⚡"
            color="purple"
          />
          <Stat
            label={t('administration.netProduction')}
            value={netProduction}
            unit={t('dashboard.unitPerDay')}
            icon="💎"
            color="green"
          />
          <Stat
            label={t('dashboard.activeMachines')}
            value={activeMachines}
            icon="🖥️"
            color="green"
            trend={
              activeMachines === 0 ? t('dashboard.buyFirstAsic') : `${totalMachines} ${t('administration.totalMachines')}`
            }
          />
        </div>
      </div>

      <Card glow="cyan">
        <h3 className="text-sm font-display font-bold text-white mb-4">
          {t('administration.accountSection')}
        </h3>
        <div className="space-y-0">
          <InfoRow label={t('administration.nickname')} value={userData?.nickname ?? '—'} />
          <InfoRow
            label={t('dashboard.balance')}
            value={`${(userData?.balance ?? 0).toFixed(2)} MCM`}
          />
          <InfoRow
            label={t('dashboard.coupons')}
            value={String(userData?.coupons ?? 0)}
          />
          <InfoRow
            label={t('administration.farmSlots')}
            value={`${totalMachines} / ${slotCapacity}`}
          />
          <InfoRow
            label={t('administration.metaBot')}
            value={
              metaBotActive
                ? t('administration.metaBotActive')
                : t('administration.metaBotInactive')
            }
          />
          <InfoRow
            label={t('administration.referralPoints')}
            value={String(userData?.referralPoints ?? 0)}
          />
          {userData?.nationality && (
            <InfoRow
              label={t('administration.nationality')}
              value={formatNationalityLabel(userData.nationality, t)}
            />
          )}
        </div>
      </Card>

      <Card glow="purple">
        <p className="text-slate-400 text-xs mb-4 max-w-2xl">{t('administration.referralsHint')}</p>
        <ReferralProgramPanel
          userData={userData}
          farmMachineCount={totalMachines}
          compact={false}
          showMyReferrals
          onVisitReferralFarm={onVisitReferralFarm}
        />
      </Card>
    </div>
  );
};

export default AdministrationTab;
