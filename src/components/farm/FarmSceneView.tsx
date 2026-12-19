import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  pickFarmSceneLayout,
  type FarmSceneSlotLayout,
} from '../../config/farmSceneLayouts';
import type { ASIC } from '../../types';
import {
  getFarmOverlaySprite,
  getFarmRackSprite,
  isFarmRackDimmed,
} from '../../utils/farmSceneSprites';
import { getMachineDisplayName } from '../../config/machineLines';
import { MachineStatusLed } from '../ui/MachineStatusLed';

interface FarmSceneViewProps {
  asics: ASIC[];
  slotCapacity: number;
  readOnly?: boolean;
  onSelectMachine?: (machine: ASIC) => void;
}

interface SceneSlotEntry {
  layout: FarmSceneSlotLayout;
  machine: ASIC | null;
}

function FarmSceneRack({
  machine,
  layout,
  readOnly,
  onSelect,
}: {
  machine: ASIC;
  layout: FarmSceneSlotLayout;
  readOnly?: boolean;
  onSelect?: (machine: ASIC) => void;
}) {
  const rackSrc = getFarmRackSprite(machine.type);
  const overlaySrc = getFarmOverlaySprite(machine);
  const dimmed = isFarmRackDimmed(machine);
  const label = getMachineDisplayName(machine.type);
  const statusActive = machine.status === 'active' && machine.disasterPaused !== true;

  return (
    <button
      type="button"
      className="mcm-farm-scene-slot group"
      style={{
        left: `${layout.x}%`,
        top: `${layout.y}%`,
        zIndex: layout.z,
        width: `${layout.width}%`,
      }}
      onClick={() => onSelect?.(machine)}
      aria-label={label}
      disabled={readOnly && !onSelect}
    >
      <div className="mcm-farm-scene-rack">
        <img
          src={rackSrc}
          alt=""
          className={`mcm-farm-scene-rack__img${dimmed ? ' mcm-farm-scene-rack__img--dimmed' : ''}`}
          draggable={false}
        />
        {overlaySrc && (
          <img src={overlaySrc} alt="" className="mcm-farm-scene-rack__overlay" draggable={false} />
        )}
      </div>
      <span className="mcm-farm-scene-slot__status">
        <MachineStatusLed active={statusActive} label={label} />
      </span>
      <span className="mcm-farm-scene-slot__label">{label}</span>
    </button>
  );
}

export const FarmSceneView: React.FC<FarmSceneViewProps> = ({
  asics,
  slotCapacity,
  readOnly = false,
  onSelectMachine,
}) => {
  const { t } = useTranslation();

  const layout = useMemo(() => pickFarmSceneLayout(slotCapacity), [slotCapacity]);

  const slots = useMemo((): SceneSlotEntry[] => {
    const visible = Math.min(slotCapacity, layout.slots.length);
    return layout.slots.slice(0, visible).map((slotLayout, index) => ({
      layout: slotLayout,
      machine: asics[index] ?? null,
    }));
  }, [asics, layout.slots, slotCapacity]);

  const overflowAsics = useMemo(() => {
    const visible = Math.min(slotCapacity, layout.slots.length);
    return asics.slice(visible);
  }, [asics, layout.slots.length, slotCapacity]);

  return (
    <div className="mcm-farm-scene">
      <div className="mcm-farm-scene__stage">
        <img
          src={layout.sceneSrc}
          alt=""
          className="mcm-farm-scene__bg"
          draggable={false}
        />
        <div className="mcm-farm-scene__slots" aria-label={t('farm.scene.aria')}>
          {slots.map(({ layout: slotLayout, machine }) =>
            machine ? (
              <FarmSceneRack
                key={machine.id}
                machine={machine}
                layout={slotLayout}
                readOnly={readOnly}
                onSelect={onSelectMachine}
              />
            ) : (
              <div
                key={`empty-${slotLayout.id}`}
                className="mcm-farm-scene-slot mcm-farm-scene-slot--empty"
                style={{
                  left: `${slotLayout.x}%`,
                  top: `${slotLayout.y}%`,
                  zIndex: slotLayout.z,
                  width: `${slotLayout.width}%`,
                }}
                aria-hidden
              />
            )
          )}
        </div>
        {!readOnly && asics.length === 0 && (
          <p className="mcm-farm-scene__hint">{t('farm.scene.emptyHint')}</p>
        )}
      </div>

      {overflowAsics.length > 0 && (
        <p className="mcm-farm-scene__overflow-note">
          {t('farm.scene.overflow', { count: overflowAsics.length })}
        </p>
      )}
    </div>
  );
};
