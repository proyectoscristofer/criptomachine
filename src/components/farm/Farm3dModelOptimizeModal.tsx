import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'framer-motion';
import { Button } from '../Button';
import { ModalPortal } from '../ui/ModalPortal';
import {
  formatModelBytes,
  getFarm3dCustomModelRecord,
  type Farm3dCustomModelMeta,
} from '../../config/farm3dCustomModelStorage';
import { optimizeFarmGlbInBrowser } from '../../utils/farmGlbBrowserOptimizer';
import { FARM_GLB_REOPTIMIZE_PRESET } from '../../config/farmGlbOptimizePresets';
import { Farm3dGlbPreviewCanvas } from './Farm3dGlbPreviewCanvas';

interface Farm3dModelOptimizeModalProps {
  model: Farm3dCustomModelMeta | null;
  open: boolean;
  onClose: () => void;
  onAcceptOptimized: (optimizedBlob: Blob) => Promise<void>;
}

export const Farm3dModelOptimizeModal: React.FC<Farm3dModelOptimizeModalProps> = ({
  model,
  open,
  onClose,
  onAcceptOptimized,
}) => {
  const { t } = useTranslation();
  const [originalBlob, setOriginalBlob] = useState<Blob | null>(null);
  const [optimizedBlob, setOptimizedBlob] = useState<Blob | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [stats, setStats] = useState<{ original: number; optimized: number } | null>(null);

  useEffect(() => {
    if (!open || !model) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !loading && !saving) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [loading, model, onClose, open, saving]);

  useEffect(() => {
    if (!open || !model) {
      setOriginalBlob(null);
      setOptimizedBlob(null);
      setError(null);
      setStats(null);
      setLoading(false);
      return;
    }

    let cancelled = false;

    const run = async () => {
      setLoading(true);
      setError(null);
      setOptimizedBlob(null);
      setStats(null);

      try {
        const record = await getFarm3dCustomModelRecord(model.id);
        if (!record || cancelled) return;

        setOriginalBlob(record.originalBlob);

        if (record.optimizedBlob) {
          setOptimizedBlob(record.optimizedBlob);
          setStats({
            original: record.originalSize,
            optimized: record.optimizedSize ?? record.optimizedBlob.size,
          });
          setLoading(false);
          return;
        }

        const arrayBuffer = await record.originalBlob.arrayBuffer();
        const result = await optimizeFarmGlbInBrowser(arrayBuffer, FARM_GLB_REOPTIMIZE_PRESET);
        if (cancelled) return;

        const blob = new Blob([result.buffer], { type: 'model/gltf-binary' });
        setOptimizedBlob(blob);
        setStats({ original: result.originalBytes, optimized: result.optimizedBytes });
      } catch (err) {
        if (!cancelled) {
          console.error('Farm3dModelOptimizeModal:', err);
          setError(t('motorgrafico.models.optimizeError'));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [model, open, t]);

  const reductionPct = useMemo(() => {
    if (!stats || stats.original <= 0) return null;
    return Math.max(0, Math.round((1 - stats.optimized / stats.original) * 100));
  }, [stats]);

  const handleAccept = async () => {
    if (!optimizedBlob || saving) return;
    setSaving(true);
    try {
      await onAcceptOptimized(optimizedBlob);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handleReoptimize = async () => {
    if (!model || !originalBlob || loading) return;
    setLoading(true);
    setError(null);
    try {
      const result = await optimizeFarmGlbInBrowser(await originalBlob.arrayBuffer(), FARM_GLB_REOPTIMIZE_PRESET);
      const blob = new Blob([result.buffer], { type: 'model/gltf-binary' });
      setOptimizedBlob(blob);
      setStats({ original: result.originalBytes, optimized: result.optimizedBytes });
    } catch (err) {
      console.error(err);
      setError(t('motorgrafico.models.optimizeError'));
    } finally {
      setLoading(false);
    }
  };

  if (!open || !model) return null;

  return (
    <ModalPortal>
      <AnimatePresence>
        <motion.div
          className="mcm-farm-model-opt-modal__backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => {
            if (!loading && !saving) onClose();
          }}
        >
          <motion.div
            className="mcm-farm-model-opt-modal"
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            onClick={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="farm-model-opt-title"
          >
            <header className="mcm-farm-model-opt-modal__header">
              <div>
                <h2 id="farm-model-opt-title" className="mcm-farm-model-opt-modal__title">
                  {t('motorgrafico.models.optimizeTitle')}
                </h2>
                <p className="mcm-farm-model-opt-modal__subtitle">{model.name}</p>
              </div>
              <button
                type="button"
                className="mcm-farm-model-opt-modal__close"
                onClick={onClose}
                disabled={loading || saving}
                aria-label={t('ui.common.close')}
              >
                ×
              </button>
            </header>

            {stats && (
              <p className="mcm-farm-model-opt-modal__stats">
                {t('motorgrafico.models.optimizeStats', {
                  original: formatModelBytes(stats.original),
                  optimized: formatModelBytes(stats.optimized),
                  reduction: reductionPct ?? 0,
                })}
              </p>
            )}

            <div className="mcm-farm-model-opt-modal__previews">
              <div className="mcm-farm-model-opt-modal__preview-pane">
                <p className="mcm-farm-model-opt-modal__preview-label">
                  {t('motorgrafico.models.previewOriginal')}
                </p>
                <Farm3dGlbPreviewCanvas blob={originalBlob} />
              </div>
              <div className="mcm-farm-model-opt-modal__preview-pane">
                <p className="mcm-farm-model-opt-modal__preview-label">
                  {t('motorgrafico.models.previewOptimized')}
                </p>
                {loading ? (
                  <div className="mcm-farm-model-opt-modal__loading" role="status">
                    {t('motorgrafico.models.optimizing')}
                  </div>
                ) : (
                  <Farm3dGlbPreviewCanvas blob={optimizedBlob} />
                )}
              </div>
            </div>

            {error && <p className="mcm-farm-model-opt-modal__error">{error}</p>}

            <div className="mcm-farm-model-opt-modal__actions">
              <Button type="button" variant="ghost" onClick={onClose} disabled={saving}>
                {t('ui.common.cancel')}
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => void handleReoptimize()}
                disabled={loading || saving || !originalBlob}
              >
                {t('motorgrafico.models.reoptimize')}
              </Button>
              <Button
                type="button"
                variant="primary"
                onClick={() => void handleAccept()}
                disabled={loading || saving || !optimizedBlob}
              >
                {saving ? t('ui.common.saving') : t('motorgrafico.models.acceptOptimized')}
              </Button>
            </div>
          </motion.div>
        </motion.div>
      </AnimatePresence>
    </ModalPortal>
  );
};
