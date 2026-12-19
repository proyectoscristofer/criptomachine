import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Farm3dSlotLayout } from '../../config/farmScene3d';
import {
  clonePlacementTransformFrom,
  createPlacementFromSlot,
  exportFarm3dPlacementsJson,
  findFarm3dPlacement,
  loadFarm3dPlacements,
  placementKey,
  removeFarm3dPlacement,
  upsertFarm3dPlacement,
  type Farm3dMachinePlacement,
} from '../../config/farmScene3dLayoutStorage';
import {
  loadFarm3dProductionHudPlacement,
  saveFarm3dProductionHudPlacement,
  clearFarm3dProductionHudPlacement,
  DEFAULT_FARM_3D_PROP_SCALE,
  DEFAULT_FARM_3D_PROP_INFO_SCALE,
  DEFAULT_FARM_3D_PROP_DISPLAY_STYLE,
  PRODUCTION_HUD_DISPLAY_STYLES,
  type Farm3dPropPlacement,
  type ProductionHudDisplayStyle,
} from '../../config/farmScene3dPropStorage';
import {
  listFarm3dCustomModels,
  subscribeFarm3dCustomModels,
  type Farm3dCustomModelMeta,
} from '../../config/farm3dCustomModelStorage';
import { buildFarm3dModelSelectorOptions } from '../../config/farm3dModelSelectorOptions';
import { getMachineDisplayName } from '../../config/machineLines';
import { Button } from '../Button';

interface FarmScene3dLayoutEditorProps {
  slotCapacity: number;
  layoutSlots: Farm3dSlotLayout[];
  placements: Farm3dMachinePlacement[];
  onPlacementsChange: (placements: Farm3dMachinePlacement[]) => void;
  draft: Farm3dMachinePlacement | null;
  onDraftChange: (draft: Farm3dMachinePlacement | null) => void;
  productionHudPlacement: Farm3dPropPlacement | null;
  productionHudDraft: Farm3dPropPlacement | null;
  onProductionHudDraftChange: (draft: Farm3dPropPlacement | null) => void;
  onProductionHudPlacementChange: (placement: Farm3dPropPlacement | null) => void;
  productionHudEditing: boolean;
  onProductionHudEditingChange: (editing: boolean) => void;
  onPlayHudAnimation?: () => void;
  onSaved?: () => void;
}

const RAD_TO_DEG = 180 / Math.PI;
const DEG_TO_RAD = Math.PI / 180;

function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}

function placementLabel(
  item: Farm3dMachinePlacement,
  customModels: Farm3dCustomModelMeta[],
  slotLabel: string
): string {
  const name =
    (item.customModelId &&
      customModels.find((model) => model.id === item.customModelId)?.name) ||
    getMachineDisplayName(item.machineType);
  return `${name} · ${slotLabel}`;
}

export const FarmScene3dLayoutEditor: React.FC<FarmScene3dLayoutEditorProps> = ({
  slotCapacity,
  layoutSlots,
  placements,
  onPlacementsChange,
  draft,
  onDraftChange,
  productionHudPlacement,
  productionHudDraft,
  onProductionHudDraftChange,
  onProductionHudPlacementChange,
  onProductionHudEditingChange,
  onPlayHudAnimation,
  onSaved,
}) => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [editorTarget, setEditorTarget] = useState<'machine' | 'productionHud'>('machine');
  const [customModels, setCustomModels] = useState<Farm3dCustomModelMeta[]>([]);
  const machineOptions = useMemo(
    () => buildFarm3dModelSelectorOptions(customModels),
    [customModels]
  );

  const [selectedModelKey, setSelectedModelKey] = useState('');
  const [slotId, setSlotId] = useState(0);
  const [cloneFromPlacementKey, setCloneFromPlacementKey] = useState('');

  const selectedModel = useMemo(
    () => machineOptions.find((option) => option.key === selectedModelKey) ?? machineOptions[0] ?? null,
    [machineOptions, selectedModelKey]
  );

  useEffect(() => {
    void listFarm3dCustomModels().then(setCustomModels);
    return subscribeFarm3dCustomModels(() => {
      void listFarm3dCustomModels().then(setCustomModels);
    });
  }, []);

  useEffect(() => {
    if (!machineOptions.length) return;
    if (!machineOptions.some((option) => option.key === selectedModelKey)) {
      setSelectedModelKey(machineOptions[0]!.key);
    }
  }, [machineOptions, selectedModelKey]);

  const slotOptions = useMemo(
    () => Array.from({ length: slotCapacity }, (_, index) => index),
    [slotCapacity]
  );

  useEffect(() => {
    if (!open || editorTarget !== 'machine' || !layoutSlots.length || !selectedModel) return;
    const saved =
      findFarm3dPlacement(
        placements,
        selectedModel.type,
        slotId,
        selectedModel.customModelId ?? null
      ) ??
      createPlacementFromSlot(
        selectedModel.type,
        slotId,
        layoutSlots,
        selectedModel.customModelId
      );
    onDraftChange(saved);
    onProductionHudEditingChange(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- recargar solo al cambiar máquina/slot
  }, [open, editorTarget, selectedModel, slotId, layoutSlots]);

  useEffect(() => {
    if (!open || editorTarget !== 'productionHud') return;
    onProductionHudEditingChange(true);
    if (productionHudDraft) return;
    if (productionHudPlacement) {
      onProductionHudDraftChange({
        ...productionHudPlacement,
        scale: productionHudPlacement.scale || DEFAULT_FARM_3D_PROP_SCALE,
        infoScale: productionHudPlacement.infoScale || DEFAULT_FARM_3D_PROP_INFO_SCALE,
        displayStyle: productionHudPlacement.displayStyle || DEFAULT_FARM_3D_PROP_DISPLAY_STYLE,
      });
      return;
    }
    const saved = loadFarm3dProductionHudPlacement();
    if (saved) {
      onProductionHudDraftChange({
        ...saved,
        scale: saved.scale || DEFAULT_FARM_3D_PROP_SCALE,
        infoScale: saved.infoScale || DEFAULT_FARM_3D_PROP_INFO_SCALE,
        displayStyle: saved.displayStyle || DEFAULT_FARM_3D_PROP_DISPLAY_STYLE,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editorTarget, productionHudPlacement]);

  useEffect(() => {
    if (open) return;
    onProductionHudEditingChange(false);
  }, [open, onProductionHudEditingChange]);

  const rotationHorizontalDeg = draft ? round3(draft.rotationY * RAD_TO_DEG) : 0;
  const rotationVerticalDeg = draft ? round3((draft.rotationX ?? 0) * RAD_TO_DEG) : 0;
  const hudRotationDeg = productionHudDraft ? round3(productionHudDraft.rotationY * RAD_TO_DEG) : 0;

  const updateDraft = (patch: Partial<Farm3dMachinePlacement>) => {
    if (!draft) return;
    onDraftChange({ ...draft, ...patch });
  };

  const updatePositionAxis = (axis: 0 | 1 | 2, value: number) => {
    if (!draft) return;
    const position = [...draft.position] as [number, number, number];
    position[axis] = value;
    updateDraft({ position });
  };

  const updateHudDraft = (patch: Partial<Farm3dPropPlacement>) => {
    if (!productionHudDraft) return;
    onProductionHudDraftChange({ ...productionHudDraft, ...patch });
  };

  const updateHudPositionAxis = (axis: 0 | 1 | 2, value: number) => {
    if (!productionHudDraft) return;
    const position = [...productionHudDraft.position] as [number, number, number];
    position[axis] = value;
    updateHudDraft({ position });
  };

  const handleSaveHud = () => {
    if (!productionHudDraft) return;
    const next: Farm3dPropPlacement = {
      ...productionHudDraft,
      position: productionHudDraft.position.map(round3) as [number, number, number],
      rotationY: round3(productionHudDraft.rotationY),
      scale: round3(Math.max(0.25, productionHudDraft.scale)),
      infoScale: round3(Math.max(0.5, Math.min(2.5, productionHudDraft.infoScale))),
      displayStyle: productionHudDraft.displayStyle,
    };
    saveFarm3dProductionHudPlacement(next);
    onProductionHudPlacementChange(next);
    onSaved?.();
  };

  const handleResetHud = () => {
    if (productionHudPlacement) {
      onProductionHudDraftChange({ ...productionHudPlacement });
      return;
    }
    const saved = loadFarm3dProductionHudPlacement();
    if (saved) onProductionHudDraftChange({ ...saved });
  };

  const handleDeleteHud = () => {
    clearFarm3dProductionHudPlacement();
    onProductionHudPlacementChange(null);
    onProductionHudDraftChange(null);
  };

  const handleSave = () => {
    if (!draft) return;
    const next = upsertFarm3dPlacement({
      ...draft,
      position: draft.position.map(round3) as [number, number, number],
      rotationY: round3(draft.rotationY),
      rotationX: round3(draft.rotationX ?? 0),
    });
    onPlacementsChange(next);
    onSaved?.();
  };

  const handleResetSlot = () => {
    if (!layoutSlots.length || !selectedModel) return;
    onDraftChange(
      createPlacementFromSlot(
        selectedModel.type,
        slotId,
        layoutSlots,
        selectedModel.customModelId
      )
    );
  };

  const handleDelete = () => {
    if (!selectedModel) return;
    const next = removeFarm3dPlacement(
      selectedModel.type,
      slotId,
      selectedModel.customModelId ?? null
    );
    onPlacementsChange(next);
    if (layoutSlots.length) {
      onDraftChange(
        createPlacementFromSlot(
          selectedModel.type,
          slotId,
          layoutSlots,
          selectedModel.customModelId
        )
      );
    }
  };

  const handleCopyJson = async () => {
    const json = exportFarm3dPlacementsJson(loadFarm3dPlacements());
    try {
      await navigator.clipboard.writeText(json);
      onSaved?.();
    } catch {
      console.log(json);
    }
  };

  const handleCloneFromSaved = (source?: Farm3dMachinePlacement) => {
    if (!draft) return;
    const resolved =
      source ??
      placements.find((item) => placementKey(item) === cloneFromPlacementKey) ??
      null;
    if (!resolved || placementKey(resolved) === placementKey(draft)) return;
    onDraftChange(clonePlacementTransformFrom(draft, resolved));
  };

  const cloneSourcePlacements = useMemo(() => {
    if (!draft) return placements;
    const draftKey = placementKey(draft);
    return placements.filter((item) => placementKey(item) !== draftKey);
  }, [draft, placements]);

  useEffect(() => {
    if (cloneSourcePlacements.length === 0) return;
    if (!cloneSourcePlacements.some((item) => placementKey(item) === cloneFromPlacementKey)) {
      setCloneFromPlacementKey(placementKey(cloneSourcePlacements[0]!));
    }
  }, [cloneFromPlacementKey, cloneSourcePlacements]);

  if (!machineOptions.length) return null;

  return (
    <div className="mcm-farm-layout-editor">
      <button
        type="button"
        className="mcm-farm-layout-editor__toggle"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
      >
        {open ? t('farm.scene3d.editorClose') : t('farm.scene3d.editorOpen')}
      </button>

      {open && (
        <div className="mcm-farm-layout-editor__panel">
          <div className="mcm-farm-layout-editor__header">
            <h3 className="mcm-farm-layout-editor__title">{t('farm.scene3d.editorTitle')}</h3>
            <p className="mcm-farm-layout-editor__hint">{t('farm.scene3d.editorHint')}</p>
          </div>

          <div className="mcm-farm-layout-editor__grid">
            <label className="mcm-farm-layout-editor__field">
              <span>{t('farm.scene3d.editorTarget')}</span>
              <select
                value={editorTarget}
                onChange={(event) =>
                  setEditorTarget(event.target.value as 'machine' | 'productionHud')
                }
              >
                <option value="machine">{t('farm.scene3d.editorTargetMachine')}</option>
                <option value="productionHud">{t('farm.scene3d.editorTargetProductionHud')}</option>
              </select>
            </label>
          </div>

          {editorTarget === 'machine' && (
          <div className="mcm-farm-layout-editor__grid">
            <label className="mcm-farm-layout-editor__field">
              <span>{t('farm.scene3d.selectMachine')}</span>
              <select
                value={selectedModelKey}
                onChange={(event) => setSelectedModelKey(event.target.value)}
              >
                {machineOptions.map((option) => (
                  <option key={option.key} value={option.key}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="mcm-farm-layout-editor__field">
              <span>{t('farm.scene3d.slot')}</span>
              <select
                value={slotId}
                onChange={(event) => setSlotId(Number(event.target.value))}
              >
                {slotOptions.map((index) => (
                  <option key={index} value={index}>
                    {t('farm.scene3d.slotLabel', { index: index + 1 })}
                  </option>
                ))}
              </select>
            </label>
          </div>
          )}

          {editorTarget === 'machine' && draft && (
            <>
              <div className="mcm-farm-layout-editor__grid mcm-farm-layout-editor__grid--coords">
                {(['x', 'y', 'z'] as const).map((axis, index) => (
                  <label key={axis} className="mcm-farm-layout-editor__field">
                    <span>{t(`farm.scene3d.pos${axis.toUpperCase()}`)}</span>
                    <input
                      type="number"
                      step={0.01}
                      value={round3(draft.position[index as 0 | 1 | 2])}
                      onChange={(event) =>
                        updatePositionAxis(index as 0 | 1 | 2, Number(event.target.value))
                      }
                    />
                  </label>
                ))}
                <label className="mcm-farm-layout-editor__field">
                  <span>{t('farm.scene3d.rotationHorizontal')}</span>
                  <input
                    type="number"
                    step={1}
                    value={rotationHorizontalDeg}
                    onChange={(event) =>
                      updateDraft({ rotationY: Number(event.target.value) * DEG_TO_RAD })
                    }
                  />
                </label>
                <label className="mcm-farm-layout-editor__field">
                  <span>{t('farm.scene3d.rotationVertical')}</span>
                  <input
                    type="number"
                    step={1}
                    value={rotationVerticalDeg}
                    onChange={(event) =>
                      updateDraft({ rotationX: Number(event.target.value) * DEG_TO_RAD })
                    }
                  />
                </label>
              </div>

              {cloneSourcePlacements.length > 0 && (
                <div className="mcm-farm-layout-editor__clone-row">
                  <label className="mcm-farm-layout-editor__field mcm-farm-layout-editor__field--grow">
                    <span>{t('farm.scene3d.cloneFromSaved')}</span>
                    <select
                      value={cloneFromPlacementKey}
                      onChange={(event) => setCloneFromPlacementKey(event.target.value)}
                    >
                      {cloneSourcePlacements.map((item) => (
                        <option key={placementKey(item)} value={placementKey(item)}>
                          {placementLabel(
                            item,
                            customModels,
                            t('farm.scene3d.slotLabel', { index: item.slotId + 1 })
                          )}
                        </option>
                      ))}
                    </select>
                  </label>
                  <Button type="button" variant="ghost" size="sm" onClick={() => handleCloneFromSaved()}>
                    {t('farm.scene3d.cloneSlotApply')}
                  </Button>
                </div>
              )}

              <div className="mcm-farm-layout-editor__actions">
                <Button type="button" size="sm" onClick={handleSave}>
                  {t('farm.scene3d.savePlacement')}
                </Button>
                <Button type="button" variant="ghost" size="sm" onClick={handleResetSlot}>
                  {t('farm.scene3d.resetSlot')}
                </Button>
                <Button type="button" variant="ghost" size="sm" onClick={handleDelete}>
                  {t('farm.scene3d.deletePlacement')}
                </Button>
                <Button type="button" variant="ghost" size="sm" onClick={handleCopyJson}>
                  {t('farm.scene3d.copyJson')}
                </Button>
              </div>
            </>
          )}

          {editorTarget === 'productionHud' && productionHudDraft && (
            <>
              <p className="mcm-farm-layout-editor__hint">{t('farm.scene3d.productionHudEditorHint')}</p>
              <div className="mcm-farm-layout-editor__grid mcm-farm-layout-editor__grid--coords">
                {(['x', 'y', 'z'] as const).map((axis, index) => (
                  <label key={axis} className="mcm-farm-layout-editor__field">
                    <span>{t(`farm.scene3d.pos${axis.toUpperCase()}`)}</span>
                    <input
                      type="number"
                      step={0.01}
                      value={round3(productionHudDraft.position[index as 0 | 1 | 2])}
                      onChange={(event) =>
                        updateHudPositionAxis(index as 0 | 1 | 2, Number(event.target.value))
                      }
                    />
                  </label>
                ))}
                <label className="mcm-farm-layout-editor__field">
                  <span>{t('farm.scene3d.rotationY')}</span>
                  <input
                    type="number"
                    step={1}
                    value={hudRotationDeg}
                    onChange={(event) =>
                      updateHudDraft({ rotationY: Number(event.target.value) * DEG_TO_RAD })
                    }
                  />
                </label>
                <label className="mcm-farm-layout-editor__field">
                  <span>{t('farm.scene3d.scale')}</span>
                  <input
                    type="range"
                    min={0.25}
                    max={3}
                    step={0.05}
                    value={productionHudDraft.scale}
                    onChange={(event) =>
                      updateHudDraft({ scale: Number(event.target.value) })
                    }
                  />
                  <span className="mcm-farm-layout-editor__scale-value">
                    {round3(productionHudDraft.scale)}×
                  </span>
                </label>
                <label className="mcm-farm-layout-editor__field">
                  <span>{t('farm.scene3d.infoScale')}</span>
                  <input
                    type="range"
                    min={0.5}
                    max={2.5}
                    step={0.05}
                    value={productionHudDraft.infoScale}
                    onChange={(event) =>
                      updateHudDraft({ infoScale: Number(event.target.value) })
                    }
                  />
                  <span className="mcm-farm-layout-editor__scale-value">
                    {round3(productionHudDraft.infoScale)}×
                  </span>
                </label>
                <label className="mcm-farm-layout-editor__field mcm-farm-layout-editor__field--grow">
                  <span>{t('farm.scene3d.displayStyle')}</span>
                  <select
                    value={productionHudDraft.displayStyle}
                    onChange={(event) =>
                      updateHudDraft({
                        displayStyle: event.target.value as ProductionHudDisplayStyle,
                      })
                    }
                  >
                    {PRODUCTION_HUD_DISPLAY_STYLES.map((style) => (
                      <option key={style} value={style}>
                        {t(`farm.scene3d.displayStyles.${style}`)}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="mcm-farm-layout-editor__actions">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => onPlayHudAnimation?.()}
                >
                  {t('farm.scene3d.playHudAnimation')}
                </Button>
                <Button type="button" size="sm" onClick={handleSaveHud}>
                  {t('farm.scene3d.savePlacement')}
                </Button>
                <Button type="button" variant="ghost" size="sm" onClick={handleResetHud}>
                  {t('farm.scene3d.resetSlot')}
                </Button>
                <Button type="button" variant="ghost" size="sm" onClick={handleDeleteHud}>
                  {t('farm.scene3d.deletePlacement')}
                </Button>
              </div>
            </>
          )}

          {editorTarget === 'machine' && placements.length > 0 && (
            <ul className="mcm-farm-layout-editor__saved">
              {placements.map((item) => {
                const slotLabel = t('farm.scene3d.slotLabel', { index: item.slotId + 1 });
                const label = placementLabel(item, customModels, slotLabel);
                const modelKey = item.customModelId ?? item.machineType;
                const isCurrentDraft = draft ? placementKey(item) === placementKey(draft) : false;
                return (
                <li key={placementKey(item)} className="mcm-farm-layout-editor__saved-item">
                  <button
                    type="button"
                    className="mcm-farm-layout-editor__saved-btn"
                    onClick={() => {
                      setSelectedModelKey(modelKey);
                      setSlotId(item.slotId);
                      onDraftChange(item);
                    }}
                  >
                    {label}
                  </button>
                  <button
                    type="button"
                    className="mcm-farm-layout-editor__saved-clone"
                    disabled={!draft || isCurrentDraft}
                    onClick={() => handleCloneFromSaved(item)}
                    aria-label={t('farm.scene3d.cloneSavedApply', { name: label })}
                    title={t('farm.scene3d.cloneSavedBtn')}
                  >
                    {t('farm.scene3d.cloneSavedBtn')}
                  </button>
                </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
};
