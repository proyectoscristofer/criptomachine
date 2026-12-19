import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';

export function WithdrawProcessingStage({ compact = false }: { compact?: boolean }) {
  const { t } = useTranslation();

  return (
    <motion.div
      key="processing"
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.45, ease: 'easeOut' }}
      className={`mcm-withdraw-confirm-stage text-center ${compact ? 'px-3 py-4 min-h-[200px]' : 'px-4 py-6 min-h-[240px]'}`}
    >
      <div className="mcm-withdraw-confirm-grid" aria-hidden />
      <div className="mcm-withdraw-confirm-scan" aria-hidden />
      <div className="mcm-withdraw-confirm-core">
        <div className="mcm-withdraw-confirm-ring mcm-withdraw-confirm-ring--1" />
        <div className="mcm-withdraw-confirm-ring mcm-withdraw-confirm-ring--2" />
        <div className="mcm-withdraw-confirm-ring mcm-withdraw-confirm-ring--3" />
        <div className="mcm-withdraw-confirm-orb" />
      </div>
      <div className="mcm-withdraw-confirm-blocks" aria-hidden>
        {Array.from({ length: 6 }).map((_, i) => (
          <span key={i} className="mcm-withdraw-confirm-block" />
        ))}
      </div>
      <p className={`mt-5 font-display font-bold text-rose-200 tracking-wide ${compact ? 'text-sm' : 'text-base'}`}>
        {t('withdraw.processingTitle')}
      </p>
      <p className={`mt-2 text-slate-400 max-w-sm mx-auto leading-relaxed ${compact ? 'text-xs' : 'text-sm'}`}>
        {t('withdraw.processingBody')}
      </p>
      <p className="mt-3 text-[11px] uppercase tracking-widest text-rose-500/70">
        {t('withdraw.processingHint')}
      </p>
    </motion.div>
  );
}

export function WithdrawSuccessStage({
  amountMcm,
  compact = false,
}: {
  amountMcm: number;
  compact?: boolean;
}) {
  const { t } = useTranslation();

  return (
    <motion.div
      key="success"
      initial={{ opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
      className={`mcm-withdraw-success-stage text-center ${compact ? 'px-3 py-6 min-h-[200px]' : 'px-4 py-8 min-h-[220px]'}`}
    >
      <div className="mcm-withdraw-success-burst" aria-hidden />
      <div className="mcm-withdraw-success-check" aria-hidden>
        ✓
      </div>
      <p className={`mt-4 font-display uppercase tracking-widest text-emerald-300/90 ${compact ? 'text-xs' : 'text-sm'}`}>
        {t('withdraw.successTitle')}
      </p>
      <p className="mcm-withdraw-success-amount">−{amountMcm.toFixed(2)} MCM</p>
      <p className={`mt-2 text-slate-400 ${compact ? 'text-xs' : 'text-sm'}`}>{t('withdraw.successBody')}</p>
    </motion.div>
  );
}
