import React from 'react';
import { FarmGridControls } from '../ui/FarmGridControls';
import { MetaBotFarmWidget } from '../MetaBotFarmWidget';
import { Button } from '../Button';
import type { FarmGridGap } from '../../hooks/useFarmGridLayout';
import type { SoundId } from '../../audio/techSounds';

export interface FarmActionBarProps {
  columns: number;
  gap: FarmGridGap;
  canIncrease: boolean;
  canDecrease: boolean;
  onIncreaseColumns: () => void;
  onDecreaseColumns: () => void;
  onCycleGap: () => void;
  claimLabel: string;
  payEnergyLabel: string;
  loading: boolean;
  onClaimAll: () => void;
  onPayEnergy: () => void;
  quickAccess?: {
    variant: 'danger' | 'primary';
    label: string;
    sound: SoundId;
    onClick: () => void;
  } | null;
  metaBot: {
    totalProduction: number;
    metaBotExpiresAt?: number;
    metaBotEnabled?: boolean;
    metaBotLastRunAt?: number;
    loading: boolean;
    toggleLoading: boolean;
    onActivate: () => void;
    onToggleEnabled: (enabled: boolean) => void;
  };
}

export const FarmActionBar: React.FC<FarmActionBarProps> = ({
  columns,
  gap,
  canIncrease,
  canDecrease,
  onIncreaseColumns,
  onDecreaseColumns,
  onCycleGap,
  claimLabel,
  payEnergyLabel,
  loading,
  onClaimAll,
  onPayEnergy,
  quickAccess,
  metaBot,
}) => (
  <div className="mcm-farm-action-bar__inner flex items-center gap-2 sm:gap-3 min-w-max sm:min-w-0 w-full">
    <FarmGridControls
      columns={columns}
      gap={gap}
      canIncrease={canIncrease}
      canDecrease={canDecrease}
      onIncrease={onIncreaseColumns}
      onDecrease={onDecreaseColumns}
      onCycleGap={onCycleGap}
    />

    <div className="mcm-farm-action-bar__actions flex items-center gap-1.5 sm:gap-2 shrink-0">
      <Button variant="success" size="sm" loading={loading} onClick={onClaimAll}>
        {claimLabel}
      </Button>
      <Button
        variant="secondary"
        size="sm"
        loading={loading}
        sound="click"
        onClick={onPayEnergy}
      >
        {payEnergyLabel}
      </Button>
      {quickAccess && (
        <Button
          variant={quickAccess.variant}
          size="sm"
          loading={loading}
          sound={quickAccess.sound}
          onClick={quickAccess.onClick}
        >
          {quickAccess.label}
        </Button>
      )}
    </div>

    <div className="mcm-farm-action-bar__metabot flex-1 min-w-[12rem] sm:min-w-[14rem] flex justify-end">
      <MetaBotFarmWidget
        totalProduction={metaBot.totalProduction}
        metaBotExpiresAt={metaBot.metaBotExpiresAt}
        metaBotEnabled={metaBot.metaBotEnabled}
        metaBotLastRunAt={metaBot.metaBotLastRunAt}
        loading={metaBot.loading}
        toggleLoading={metaBot.toggleLoading}
        onActivate={metaBot.onActivate}
        onToggleEnabled={metaBot.onToggleEnabled}
        compact
      />
    </div>
  </div>
);
