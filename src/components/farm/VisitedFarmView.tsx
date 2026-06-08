import React from 'react';
import { useTranslation } from 'react-i18next';
import { MachineCard } from '../MachineCard';
import { FarmEmptySlotCard } from '../FarmEmptySlotCard';
import { SectionHeader } from '../ui/SectionHeader';
import { EmptyState } from '../ui/EmptyState';
import { Badge } from '../ui/Badge';
import { useFarmGridLayout } from '../../hooks/useFarmGridLayout';
import { useFarmCardSize } from '../../hooks/useFarmCardSize';
import type { PublicFarmData } from '../../types';

interface VisitedFarmViewProps {
  farm: PublicFarmData;
}

export const VisitedFarmView: React.FC<VisitedFarmViewProps> = ({ farm }) => {
  const { t } = useTranslation();
  const farmGrid = useFarmGridLayout();
  const { isCompact: compactFarmCards } = useFarmCardSize();
  const emptySlotCount = Math.max(0, farm.slotCapacity - farm.machineCount);

  return (
    <>
      <SectionHeader
        title={t('farm.visit.farmTitle', { nickname: farm.nickname })}
        subtitle={t('farm.visit.readOnlyHint')}
        trailing={
          <div className="flex flex-wrap gap-2 justify-end">
            <Badge variant="cyan">
              {t('farm.slots.usage', { used: `${farm.machineCount}/${farm.slotCapacity}` })}
            </Badge>
            {farm.metaBotRunning && (
              <Badge variant="green">{t('farm.visit.metaBotActive')}</Badge>
            )}
          </div>
        }
      />

      {farm.machineCount === 0 ? (
        <EmptyState
          icon="🏭"
          title={t('farm.visit.emptyTitle')}
          description={t('farm.visit.emptyDescription')}
        />
      ) : (
        <div
          className={`mcm-farm-grid grid ${farmGrid.gapClass}${compactFarmCards ? ' mcm-farm-cards-compact' : ''}`}
          style={{ gridTemplateColumns: `repeat(${farmGrid.columns}, minmax(0, 1fr))` }}
        >
          {farm.asics.map((machine) => (
            <MachineCard key={machine.id} machine={machine} readOnly />
          ))}
          {Array.from({ length: emptySlotCount }, (_, i) => (
            <FarmEmptySlotCard key={`visited-empty-${i}`} />
          ))}
        </div>
      )}
    </>
  );
};
