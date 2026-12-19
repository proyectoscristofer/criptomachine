import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../Button';
import {
  deleteFarm3dCustomModel,
  formatModelBytes,
  listFarm3dCustomModels,
  saveFarm3dCustomModelGlbStats,
  saveFarm3dCustomModelOptimized,
  subscribeFarm3dCustomModels,
  type Farm3dCustomModelCategory,
  type Farm3dCustomModelMeta,
  type FarmGlbStats,
} from '../../config/farm3dCustomModelStorage';
import {
  getFarm3dLineAssignments,
  getFarm3dLineAssignment,
  setFarm3dLineAssignment,
  subscribeFarm3dLineAssignments,
} from '../../config/farm3dLineModelAssignments';
import {
  getFarm3dMachineAssignments,
  getFarm3dMachineAssignment,
  setFarm3dMachineAssignment,
  subscribeFarm3dMachineAssignments,
} from '../../config/farm3dMachineModelAssignments';
import { resolveMachineTypeFromModelName } from '../../config/farm3dModelInventory';
import { getMachineLine, type MachineLine } from '../../config/machineLines';
import { useToast } from '../../context/ToastContext';
import type { MachineType } from '../../types';
import { formatFarmGlbStatsSummary, inspectFarmGlbBlob } from '../../utils/inspectFarmGlb';
import { Farm3dModelOptimizeModal } from './Farm3dModelOptimizeModal';
import { Farm3dModelUploadFlow } from './Farm3dModelUploadFlow';

function effectiveModelStats(model: Farm3dCustomModelMeta): FarmGlbStats | null {
  return model.optimizedGlbStats ?? model.glbStats;
}

function effectiveModelBytes(model: Farm3dCustomModelMeta): number {
  return model.optimizedSize ?? model.originalSize;
}

const Farm3dModelStatsMeta: React.FC<{ model: Farm3dCustomModelMeta }> = ({ model }) => {
  const { t } = useTranslation();
  const stats = effectiveModelStats(model);

  if (!stats) {
    return (
      <span className="mcm-farm-model-library__item-meta">
        {formatModelBytes(model.originalSize)}
        {model.optimizedSize != null ? ` → ${formatModelBytes(model.optimizedSize)}` : ''}
        {' · '}
        {t('motorgrafico.models.statsPending')}
      </span>
    );
  }

  return (
    <span className="mcm-farm-model-library__item-meta">
      {formatModelBytes(effectiveModelBytes(model))}
      {' · '}
      {formatFarmGlbStatsSummary(stats)}
    </span>
  );
};

function isModelActive(model: Farm3dCustomModelMeta): boolean {
  const machineType = resolveMachineTypeFromModelName(model.name);
  if (machineType && getFarm3dMachineAssignment(machineType) === model.id) return true;
  if (machineType) {
    const line = getMachineLine(machineType);
    if (line && getFarm3dLineAssignment(line) === model.id) return true;
  }
  return false;
}

export const Farm3dModelLibraryPanel: React.FC = () => {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const [models, setModels] = useState<Farm3dCustomModelMeta[]>([]);
  const [filter, setFilter] = useState<Farm3dCustomModelCategory | 'all'>('all');
  const [optimizeTarget, setOptimizeTarget] = useState<Farm3dCustomModelMeta | null>(null);
  const [optimizeOpen, setOptimizeOpen] = useState(false);
  const [assignmentsRevision, setAssignmentsRevision] = useState(0);
  const [open, setOpen] = useState(false);

  const refresh = useCallback(() => {
    void listFarm3dCustomModels().then(setModels);
  }, []);

  useEffect(() => {
    refresh();
    return subscribeFarm3dCustomModels(refresh);
  }, [refresh]);

  useEffect(() => {
    const bump = () => setAssignmentsRevision((revision) => revision + 1);
    const unsubLine = subscribeFarm3dLineAssignments(bump);
    const unsubMachine = subscribeFarm3dMachineAssignments(bump);
    return () => {
      unsubLine();
      unsubMachine();
    };
  }, []);

  useEffect(() => {
    for (const model of models) {
      if (model.glbStats && (!model.optimizedSize || model.optimizedGlbStats)) continue;
      void (async () => {
        const { getFarm3dCustomModelRecord } = await import('../../config/farm3dCustomModelStorage');
        const record = await getFarm3dCustomModelRecord(model.id);
        if (!record) return;
        if (!record.glbStats) {
          const stats = await inspectFarmGlbBlob(record.originalBlob);
          await saveFarm3dCustomModelGlbStats(model.id, 'original', stats);
        }
        if (record.optimizedBlob && !record.optimizedGlbStats) {
          const stats = await inspectFarmGlbBlob(record.optimizedBlob);
          await saveFarm3dCustomModelGlbStats(model.id, 'optimized', stats);
        }
      })().catch((err) => console.error('Farm3dModelLibraryPanel stats:', err));
    }
  }, [models]);

  const visibleModels = useMemo(() => {
    void assignmentsRevision;
    const filtered = filter === 'all' ? models : models.filter((model) => model.category === filter);
    return filtered.filter((model) => !isModelActive(model));
  }, [filter, models, assignmentsRevision]);

  const openOptimize = (model: Farm3dCustomModelMeta) => {
    setOptimizeTarget(model);
    setOptimizeOpen(true);
  };

  const handleAcceptOptimized = async (optimizedBlob: Blob) => {
    if (!optimizeTarget) return;
    const optimizedGlbStats = await inspectFarmGlbBlob(optimizedBlob);
    await saveFarm3dCustomModelOptimized(optimizeTarget.id, optimizedBlob, optimizedGlbStats);
  };

  const handleSaveChanges = (model: Farm3dCustomModelMeta) => {
    const machineType = resolveMachineTypeFromModelName(model.name);
    if (!machineType) {
      showToast(t('motorgrafico.models.saveNoMatch'), 'error');
      return;
    }
    setFarm3dMachineAssignment(machineType, model.id);
    const line = getMachineLine(machineType);
    if (line) setFarm3dLineAssignment(line, model.id);
    showToast(t('motorgrafico.models.saveSuccess', { name: model.name }), 'success');
  };

  const handleDelete = async (model: Farm3dCustomModelMeta) => {
    if (!window.confirm(t('motorgrafico.models.deleteConfirm', { name: model.name }))) return;
    const lineAssignments = getFarm3dLineAssignments();
    for (const [line, modelId] of Object.entries(lineAssignments)) {
      if (modelId === model.id) setFarm3dLineAssignment(line as MachineLine, null);
    }
    const machineAssignments = getFarm3dMachineAssignments();
    for (const [type, modelId] of Object.entries(machineAssignments)) {
      if (modelId === model.id) setFarm3dMachineAssignment(type as MachineType, null);
    }
    await deleteFarm3dCustomModel(model.id);
  };

  return (
    <>
      <div className="mcm-farm-model-library">
        <button
          type="button"
          className="mcm-farm-model-library__toggle"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
        >
          {open ? t('motorgrafico.models.libraryClose') : t('motorgrafico.models.libraryOpen')}
        </button>

        {open && (
          <div className="mcm-farm-model-library__panel">
            <div className="mcm-farm-model-library__header">
              <div>
                <h3 className="mcm-farm-model-library__title">{t('motorgrafico.models.title')}</h3>
                <p className="mcm-farm-model-library__hint">{t('motorgrafico.models.hint')}</p>
              </div>
            </div>

            <Farm3dModelUploadFlow />

            <div className="mcm-farm-model-library__filters">
              <button
                type="button"
                className={`mcm-farm-model-library__filter${filter === 'all' ? ' is-active' : ''}`}
                onClick={() => setFilter('all')}
              >
                {t('motorgrafico.models.filterAll')}
              </button>
              <button
                type="button"
                className={`mcm-farm-model-library__filter${filter === 'miners' ? ' is-active' : ''}`}
                onClick={() => setFilter('miners')}
              >
                {t('motorgrafico.models.categoryMiners')}
              </button>
              <button
                type="button"
                className={`mcm-farm-model-library__filter${filter === 'others' ? ' is-active' : ''}`}
                onClick={() => setFilter('others')}
              >
                {t('motorgrafico.models.categoryOthers')}
              </button>
            </div>

            {visibleModels.length === 0 ? (
              <p className="mcm-farm-model-library__empty">
                {models.length > 0
                  ? t('motorgrafico.models.allActive')
                  : t('motorgrafico.models.empty')}
              </p>
            ) : (
              <ul className="mcm-farm-model-library__list">
                {visibleModels.map((model) => (
                  <li key={model.id} className="mcm-farm-model-library__item">
                    <div className="mcm-farm-model-library__item-main">
                      <strong>{model.name}</strong>
                      <Farm3dModelStatsMeta model={model} />
                    </div>
                    <div className="mcm-farm-model-library__item-actions">
                      <Button
                        type="button"
                        size="sm"
                        variant="primary"
                        onClick={() => handleSaveChanges(model)}
                      >
                        {t('motorgrafico.models.saveChanges')}
                      </Button>
                      <Button type="button" size="sm" variant="secondary" onClick={() => openOptimize(model)}>
                        {t('motorgrafico.models.optimize')}
                      </Button>
                      <button
                        type="button"
                        className="mcm-farm-model-library__delete"
                        onClick={() => void handleDelete(model)}
                        aria-label={t('motorgrafico.models.delete', { name: model.name })}
                      >
                        ×
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      <Farm3dModelOptimizeModal
        model={optimizeTarget}
        open={optimizeOpen}
        onClose={() => {
          setOptimizeOpen(false);
          setOptimizeTarget(null);
        }}
        onAcceptOptimized={handleAcceptOptimized}
      />
    </>
  );
};
