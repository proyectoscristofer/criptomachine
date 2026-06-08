import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { Button } from './Button';
import { getNextFarmSlotPrice } from '../config/farmSlots';

interface FarmSlotPurchaseCardProps {
  extraSlotsPurchased: number;
  balance: number;
  loading?: boolean;
  onPurchase: () => void;
}

export const FarmSlotPurchaseCard: React.FC<FarmSlotPurchaseCardProps> = ({
  extraSlotsPurchased,
  balance,
  loading = false,
  onPurchase,
}) => {
  const { t } = useTranslation();
  const price = getNextFarmSlotPrice(extraSlotsPurchased);
  const canAfford = balance >= price;
  const formatMcm = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2));

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative flex flex-col items-center justify-center min-h-[280px] rounded-2xl border border-amber-500/30 bg-gradient-to-b from-amber-950/20 to-[#050810]/80 ring-1 ring-amber-500/10 p-5 text-center gap-3"
    >
      <span className="text-3xl" aria-hidden>
        ➕
      </span>
      <div>
        <h3 className="font-display font-bold text-sm text-amber-300">
          {t('farm.slots.buyTitle')}
        </h3>
        <p className="text-[11px] text-slate-400 mt-1">{t('farm.slots.buyHint')}</p>
      </div>
      <p className="font-mono font-bold text-white text-sm">
        {formatMcm(price)} MCM
        <span className="text-slate-500 font-normal text-xs ml-1">≈ ${formatMcm(price)}</span>
      </p>
      <Button
        variant={canAfford ? 'primary' : 'ghost'}
        size="sm"
        fullWidth
        disabled={!canAfford}
        loading={loading}
        onClick={onPurchase}
      >
        {canAfford
          ? t('farm.slots.buyAction')
          : t('farm.slots.shortfall', { amount: formatMcm(price - balance) })}
      </Button>
    </motion.div>
  );
};
