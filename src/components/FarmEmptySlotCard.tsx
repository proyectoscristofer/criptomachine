import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';

export const FarmEmptySlotCard: React.FC = () => {
  const { t } = useTranslation();

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      className="mcm-farm-slot-empty mcm-hud-card-shell mcm-hud-card-shell--dashed relative flex flex-col items-center justify-center min-h-[280px]"
    >
      <div
        className="absolute inset-0 opacity-30"
        style={{
          background:
            'repeating-linear-gradient(135deg, transparent, transparent 8px, rgba(100,116,139,0.08) 8px, rgba(100,116,139,0.08) 16px)',
        }}
        aria-hidden
      />
      <span className="relative z-[1] text-3xl opacity-40" aria-hidden>
        ⬚
      </span>
      <p className="relative z-[1] text-[11px] text-slate-500 mt-2 font-medium uppercase tracking-wider">
        {t('farm.slots.empty')}
      </p>
    </motion.div>
  );
};
