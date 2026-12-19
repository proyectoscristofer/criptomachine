import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  listFarm3dPreviewOptions,
  type Farm3dPreviewEntry,
} from '../../config/farmScene3dPreview';
import {
  listFarm3dCustomModels,
  subscribeFarm3dCustomModels,
  type Farm3dCustomModelMeta,
} from '../../config/farm3dCustomModelStorage';
import { buildFarm3dModelSelectorOptions } from '../../config/farm3dModelSelectorOptions';
import { Button } from '../Button';

interface FarmMachineBaseSelectorProps {
  previewEntries: Farm3dPreviewEntry[];
  slotCapacity: number;
  realMachineCount: number;
  canAdd: boolean;
  onAdd: (entry: Farm3dPreviewEntry) => void;
  onRemove: (index: number) => void;
  onClear: () => void;
}

export const FarmMachineBaseSelector: React.FC<FarmMachineBaseSelectorProps> = ({
  previewEntries,
  slotCapacity,
  realMachineCount,
  canAdd,
  onAdd,
  onRemove,
  onClear,
}) => {
  const { t } = useTranslation();
  const [customModels, setCustomModels] = useState<Farm3dCustomModelMeta[]>([]);
  const [selectedKey, setSelectedKey] = useState('');

  useEffect(() => {
    void listFarm3dCustomModels().then(setCustomModels);
    return subscribeFarm3dCustomModels(() => {
      void listFarm3dCustomModels().then(setCustomModels);
    });
  }, []);

  const options = useMemo(() => buildFarm3dModelSelectorOptions(customModels), [customModels]);

  useEffect(() => {
    if (!options.length) return;
    if (!options.some((option) => option.key === selectedKey)) {
      setSelectedKey(options[0].key);
    }
  }, [options, selectedKey]);

  const freeSlots = Math.max(0, slotCapacity - realMachineCount - previewEntries.length);

  const handleAdd = () => {
    if (!canAdd) return;
    const option = options.find((item) => item.key === selectedKey);
    if (!option) return;
    onAdd({
      type: option.type,
      label: option.label,
      customModelId: option.customModelId,
    });
  };

  if (!options.length && !listFarm3dPreviewOptions().length) return null;

  return (
    <div className="mcm-farm-base-selector">
      <div className="mcm-farm-base-selector__header">
        <div>
          <h3 className="mcm-farm-base-selector__title">{t('farm.scene3d.baseSelectorTitle')}</h3>
          <p className="mcm-farm-base-selector__subtitle">{t('farm.scene3d.baseSelectorHint')}</p>
        </div>
        {previewEntries.length > 0 && (
          <Button type="button" variant="ghost" size="sm" onClick={onClear}>
            {t('farm.scene3d.clearBases')}
          </Button>
        )}
      </div>

      <div className="mcm-farm-base-selector__row">
        <select
          className="mcm-farm-base-selector__select"
          value={selectedKey}
          onChange={(event) => setSelectedKey(event.target.value)}
          aria-label={t('farm.scene3d.selectMachine')}
        >
          {options.map((option) => (
            <option key={option.key} value={option.key}>
              {option.label}
            </option>
          ))}
        </select>
        <Button type="button" size="sm" disabled={!canAdd} onClick={handleAdd}>
          {t('farm.scene3d.addBase')}
        </Button>
      </div>

      <p className="mcm-farm-base-selector__meta">
        {t('farm.scene3d.slotsFree', { count: freeSlots, capacity: slotCapacity })}
      </p>

      {previewEntries.length > 0 && (
        <ul className="mcm-farm-base-selector__list">
          {previewEntries.map((entry, index) => (
            <li key={`${entry.customModelId ?? entry.type}-${index}`} className="mcm-farm-base-selector__item">
              <span>{entry.label}</span>
              <button
                type="button"
                className="mcm-farm-base-selector__remove"
                onClick={() => onRemove(index)}
                aria-label={t('farm.scene3d.removeBase', { name: entry.label })}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
