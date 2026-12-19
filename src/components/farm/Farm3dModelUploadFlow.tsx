import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../Button';
import type { MachineLine } from '../../config/machineLines';
import type { MachineType } from '../../types';
import {
  formatEvolutionLabel,
  listSeriesForGroup,
  type Farm3dSeriesGroup,
  type Farm3dUploadCategory,
} from '../../config/farm3dUploadCatalog';
import {
  formatModelBytes,
  listFarm3dCustomModels,
  subscribeFarm3dCustomModels,
  type Farm3dCustomModelMeta,
} from '../../config/farm3dCustomModelStorage';
import {
  countFarm3dCustomModelsForSeries,
  hasFarm3dCustomModelForType,
} from '../../config/farm3dModelInventory';
import { inspectFarmGlbBlob, formatFarmGlbStatsSummary } from '../../utils/inspectFarmGlb';
import { optimizeFarmGlbInBrowser } from '../../utils/farmGlbBrowserOptimizer';
import { persistFarm3dModel } from '../../utils/importFarm3dModel';
import { Farm3dGlbPreviewCanvas } from './Farm3dGlbPreviewCanvas';
import type { FarmGlbStats } from '../../utils/inspectFarmGlb';

type MinerStep = 'category' | 'seriesGroup' | 'series' | 'evolution' | 'upload';
type OtherStep = 'category' | 'upload';

export const Farm3dModelUploadFlow: React.FC = () => {
  const { t } = useTranslation();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<Farm3dUploadCategory | null>(null);
  const [seriesGroup, setSeriesGroup] = useState<Farm3dSeriesGroup | null>(null);
  const [selectedLine, setSelectedLine] = useState<MachineLine | null>(null);
  const [selectedType, setSelectedType] = useState<MachineType | null>(null);
  const [otherName, setOtherName] = useState('');

  const [originalBlob, setOriginalBlob] = useState<Blob | null>(null);
  const [optimizedBlob, setOptimizedBlob] = useState<Blob | null>(null);
  const [fileName, setFileName] = useState('');
  const [originalStats, setOriginalStats] = useState<FarmGlbStats | null>(null);
  const [optimizedStats, setOptimizedStats] = useState<FarmGlbStats | null>(null);
  const [optimizing, setOptimizing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [customModels, setCustomModels] = useState<Farm3dCustomModelMeta[]>([]);

  useEffect(() => {
    void listFarm3dCustomModels().then(setCustomModels);
    return subscribeFarm3dCustomModels(() => {
      void listFarm3dCustomModels().then(setCustomModels);
    });
  }, []);

  const minerStep = useMemo((): MinerStep => {
    if (!category || category !== 'miners') return 'category';
    if (!seriesGroup) return 'seriesGroup';
    if (!selectedLine) return 'series';
    if (!selectedType) return 'evolution';
    return 'upload';
  }, [category, seriesGroup, selectedLine, selectedType]);

  const otherStep = useMemo((): OtherStep => {
    if (!category) return 'category';
    return 'upload';
  }, [category]);

  const activeStep = category === 'others' ? otherStep : minerStep;

  const seriesOptions = useMemo(
    () => (seriesGroup ? listSeriesForGroup(seriesGroup) : []),
    [seriesGroup]
  );

  const evolutionOptions = useMemo(() => {
    const series = seriesOptions.find((item) => item.line === selectedLine);
    return series?.tiers ?? [];
  }, [selectedLine, seriesOptions]);

  const resetFlow = () => {
    setCategory(null);
    setSeriesGroup(null);
    setSelectedLine(null);
    setSelectedType(null);
    setOtherName('');
    resetUploadState();
  };

  const resetUploadState = () => {
    setOriginalBlob(null);
    setOptimizedBlob(null);
    setFileName('');
    setOriginalStats(null);
    setOptimizedStats(null);
    setOptimizing(false);
    setError(null);
  };

  const closeFlow = () => {
    setOpen(false);
    resetFlow();
  };

  const handlePickCategory = (next: Farm3dUploadCategory) => {
    setCategory(next);
    setSeriesGroup(null);
    setSelectedLine(null);
    setSelectedType(null);
    setOtherName('');
    resetUploadState();
  };

  const handlePickSeriesGroup = (next: Farm3dSeriesGroup) => {
    setSeriesGroup(next);
    setSelectedLine(null);
    setSelectedType(null);
    resetUploadState();
  };

  const handlePickSeries = (line: MachineLine) => {
    setSelectedLine(line);
    setSelectedType(null);
    resetUploadState();
  };

  const handlePickEvolution = (type: MachineType) => {
    setSelectedType(type);
    resetUploadState();
  };

  const canPickFile =
    category === 'others' ? otherName.trim().length > 0 : selectedType != null;

  const targetLabel = useMemo(() => {
    if (category === 'others') return otherName.trim() || t('motorgrafico.models.upload.otherLabel');
    if (selectedType) return formatEvolutionLabel(selectedType);
    return '';
  }, [category, otherName, selectedType, t]);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.glb')) {
      window.alert(t('motorgrafico.models.glbOnly'));
      return;
    }

    setOptimizing(true);
    setError(null);
    resetUploadState();
    setFileName(file.name);

    try {
      const arrayBuffer = await file.arrayBuffer();
      const original = new Blob([arrayBuffer], { type: 'model/gltf-binary' });
      const origStats = await inspectFarmGlbBlob(original);
      const result = await optimizeFarmGlbInBrowser(arrayBuffer);
      const optimized = new Blob([result.buffer], { type: 'model/gltf-binary' });
      const optStats = await inspectFarmGlbBlob(optimized);

      setOriginalBlob(original);
      setOptimizedBlob(optimized);
      setOriginalStats(origStats);
      setOptimizedStats(optStats);
    } catch (err) {
      console.error('Farm3dModelUploadFlow optimize:', err);
      setError(t('motorgrafico.models.optimizeError'));
    } finally {
      setOptimizing(false);
    }
  };

  const handleSave = async () => {
    if (!originalBlob || !optimizedBlob || !category) return;

    const name =
      category === 'others'
        ? otherName.trim()
        : selectedType ?? otherName.trim();

    if (!name) return;

    setSaving(true);
    setError(null);
    try {
      await persistFarm3dModel({
        name,
        category,
        fileName: fileName || `${name}.glb`,
        originalBlob,
        optimizedBlob,
        glbStats: originalStats,
        optimizedGlbStats: optimizedStats,
        assignLine: category === 'miners' ? selectedLine ?? undefined : undefined,
      });
      closeFlow();
    } catch (err) {
      console.error('Farm3dModelUploadFlow save:', err);
      setError(t('motorgrafico.models.upload.saveError'));
    } finally {
      setSaving(false);
    }
  };

  const goBack = () => {
    if (category === 'others') {
      if (activeStep === 'upload') {
        setCategory(null);
        setOtherName('');
        resetUploadState();
      } else {
        closeFlow();
      }
      return;
    }
    if (activeStep === 'upload') {
      setSelectedType(null);
      resetUploadState();
    } else if (activeStep === 'evolution') {
      setSelectedLine(null);
    } else if (activeStep === 'series') {
      setSeriesGroup(null);
    } else if (activeStep === 'seriesGroup') {
      setCategory(null);
    } else {
      closeFlow();
    }
  };

  const stepTitle = () => {
    switch (activeStep) {
      case 'category':
        return t('motorgrafico.models.upload.stepCategory');
      case 'seriesGroup':
        return t('motorgrafico.models.upload.stepSeriesGroup');
      case 'series':
        return t('motorgrafico.models.upload.stepSeries');
      case 'evolution':
        return t('motorgrafico.models.upload.stepEvolution');
      case 'upload':
        return t('motorgrafico.models.upload.stepUpload');
      default:
        return '';
    }
  };

  return (
    <section className="mcm-farm-model-upload" aria-label={t('motorgrafico.models.upload.title')}>
      <Button
        type="button"
        size="sm"
        variant="primary"
        className="mcm-farm-model-upload__toggle"
        onClick={() => (open ? closeFlow() : setOpen(true))}
      >
        {open ? t('motorgrafico.models.upload.close') : t('motorgrafico.models.upload.open')}
      </Button>

      {open && (
        <div className="mcm-farm-model-upload__flow">
          <header className="mcm-farm-model-upload__head">
            <div>
              <h4 className="mcm-farm-model-upload__title">{t('motorgrafico.models.upload.title')}</h4>
              <p className="mcm-farm-model-upload__step">{stepTitle()}</p>
            </div>
            <button
              type="button"
              className="mcm-farm-model-upload__back"
              onClick={goBack}
              disabled={optimizing || saving}
            >
              {t('motorgrafico.models.upload.back')}
            </button>
          </header>

          {activeStep === 'category' && (
            <div className="mcm-farm-model-upload__choices">
              <button
                type="button"
                className={`mcm-farm-model-upload__choice${category === 'miners' ? ' is-active' : ''}`}
                onClick={() => handlePickCategory('miners')}
              >
                {t('motorgrafico.models.categoryMiners')}
              </button>
              <button
                type="button"
                className={`mcm-farm-model-upload__choice${category === 'others' ? ' is-active' : ''}`}
                onClick={() => handlePickCategory('others')}
              >
                {t('motorgrafico.models.categoryOthers')}
              </button>
            </div>
          )}

          {activeStep === 'seriesGroup' && (
            <div className="mcm-farm-model-upload__choices">
              <button
                type="button"
                className={`mcm-farm-model-upload__choice${seriesGroup === 'basic' ? ' is-active' : ''}`}
                onClick={() => handlePickSeriesGroup('basic')}
              >
                {t('motorgrafico.models.upload.seriesBasic')}
              </button>
              <button
                type="button"
                className={`mcm-farm-model-upload__choice${seriesGroup === 'industrial' ? ' is-active' : ''}`}
                onClick={() => handlePickSeriesGroup('industrial')}
              >
                {t('motorgrafico.models.upload.seriesIndustrial')}
              </button>
            </div>
          )}

          {activeStep === 'series' && (
            <div className="mcm-farm-model-upload__choices mcm-farm-model-upload__choices--grid">
              {seriesOptions.map((series) => {
                const coverage = countFarm3dCustomModelsForSeries(series.line, customModels);
                const hasAnyUpload = coverage.uploaded > 0;
                const allUploaded = coverage.uploaded === coverage.total && coverage.total > 0;
                return (
                <button
                  key={series.line}
                  type="button"
                  className={`mcm-farm-model-upload__choice${selectedLine === series.line ? ' is-active' : ''}${allUploaded ? ' is-uploaded' : hasAnyUpload ? ' is-partial' : ''}`}
                  onClick={() => handlePickSeries(series.line)}
                >
                  {series.label}
                  {hasAnyUpload ? (
                    <span className="mcm-farm-model-upload__choice-badge">
                      {coverage.uploaded}/{coverage.total}
                    </span>
                  ) : null}
                </button>
                );
              })}
            </div>
          )}

          {activeStep === 'evolution' && (
            <div className="mcm-farm-model-upload__choices mcm-farm-model-upload__choices--stack">
              {evolutionOptions.map((type) => {
                const hasGlb = hasFarm3dCustomModelForType(type, customModels);
                return (
                <button
                  key={type}
                  type="button"
                  className={`mcm-farm-model-upload__choice mcm-farm-model-upload__choice--wide${selectedType === type ? ' is-active' : ''}${hasGlb ? ' is-uploaded' : ''}`}
                  onClick={() => handlePickEvolution(type)}
                  aria-label={
                    hasGlb
                      ? t('motorgrafico.models.upload.hasGlb', { label: formatEvolutionLabel(type) })
                      : formatEvolutionLabel(type)
                  }
                >
                  {formatEvolutionLabel(type)}
                  {hasGlb ? (
                    <span className="mcm-farm-model-upload__choice-badge mcm-farm-model-upload__choice-badge--glb">
                      GLB
                    </span>
                  ) : null}
                </button>
                );
              })}
            </div>
          )}

          {activeStep === 'upload' && (
            <div className="mcm-farm-model-upload__upload">
              {category === 'others' && (
                <label className="mcm-farm-model-upload__field">
                  <span>{t('motorgrafico.models.name')}</span>
                  <input
                    type="text"
                    value={otherName}
                    onChange={(event) => setOtherName(event.target.value)}
                    placeholder={t('motorgrafico.models.namePlaceholder')}
                  />
                </label>
              )}

              {category === 'miners' && targetLabel && (
                <p className="mcm-farm-model-upload__target">
                  {t('motorgrafico.models.upload.target', { target: targetLabel })}
                </p>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept=".glb,model/gltf-binary"
                className="sr-only"
                onChange={(event) => void handleFileChange(event)}
              />

              <Button
                type="button"
                size="sm"
                disabled={!canPickFile || optimizing || saving}
                onClick={() => fileInputRef.current?.click()}
              >
                {optimizing
                  ? t('motorgrafico.models.optimizingOnUpload')
                  : t('motorgrafico.models.upload.pickFile')}
              </Button>

              {originalStats && optimizedStats && (
                <p className="mcm-farm-model-upload__stats">
                  {formatModelBytes(originalStats.fileBytes)} → {formatModelBytes(optimizedStats.fileBytes)}
                  {' · '}
                  {formatFarmGlbStatsSummary(optimizedStats)}
                </p>
              )}

              <div className="mcm-farm-model-upload__previews">
                <div className="mcm-farm-model-upload__preview-pane">
                  <p className="mcm-farm-model-upload__preview-label">
                    {t('motorgrafico.models.previewOriginal')}
                  </p>
                  {originalBlob ? (
                    <Farm3dGlbPreviewCanvas blob={originalBlob} />
                  ) : (
                    <div className="mcm-farm-model-upload__preview-empty" aria-hidden />
                  )}
                </div>
                <div className="mcm-farm-model-upload__preview-pane">
                  <p className="mcm-farm-model-upload__preview-label">
                    {t('motorgrafico.models.previewOptimized')}
                  </p>
                  {optimizing ? (
                    <div className="mcm-farm-model-upload__preview-loading" role="status">
                      {t('motorgrafico.models.optimizing')}
                    </div>
                  ) : optimizedBlob ? (
                    <Farm3dGlbPreviewCanvas blob={optimizedBlob} />
                  ) : (
                    <div className="mcm-farm-model-upload__preview-empty" aria-hidden />
                  )}
                </div>
              </div>

              {error && <p className="mcm-farm-model-upload__error">{error}</p>}

              <Button
                type="button"
                size="sm"
                variant="primary"
                disabled={!optimizedBlob || optimizing || saving}
                onClick={() => void handleSave()}
              >
                {saving ? t('ui.common.saving') : t('motorgrafico.models.upload.save')}
              </Button>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
