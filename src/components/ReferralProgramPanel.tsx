import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from './Button';
import { Badge } from './ui/Badge';
import { cloudFunctionsService } from '../services/cloudFunctionsService';
import { useToast } from '../context/ToastContext';
import { useSound } from '../context/SoundContext';
import { translateServerMessage } from '../utils/translateServerMessage';
import {
  REFERRAL_POINTS_FOR_REWARD,
  REFERRAL_REWARD_MACHINE,
} from '../config/referrals';
import { buildReferralLink } from '../utils/referralStorage';
import { MyReferralsSection } from './MyReferralsSection';
import type { User } from '../types';

const inputClass =
  'min-w-0 flex-1 font-mono text-[10px] sm:text-xs bg-black/40 border border-cyan-500/20 rounded-lg px-2.5 py-1.5 text-cyan-300/90';

interface ReferralProgramPanelProps {
  userData: User | null;
  farmMachineCount: number;
  compact?: boolean;
  showMyReferrals?: boolean;
  onVisitReferralFarm?: (nickname: string) => void;
}

export const ReferralProgramPanel: React.FC<ReferralProgramPanelProps> = ({
  userData,
  farmMachineCount: _farmMachineCount,
  compact = false,
  showMyReferrals = false,
  onVisitReferralFarm,
}) => {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const { play } = useSound();
  const [claiming, setClaiming] = useState(false);

  const referralPoints = userData?.referralPoints ?? 0;
  const referralNickname = userData?.nickname?.trim();
  const hasReferralLink = Boolean(referralNickname);
  const referralLink = referralNickname ? buildReferralLink(referralNickname) ?? '' : '';
  const canClaimSpark = referralPoints >= REFERRAL_POINTS_FOR_REWARD;

  const handleCopy = () => {
    void navigator.clipboard.writeText(referralLink);
    showToast(t('shop.linkCopied'), 'success');
  };

  const handleClaim = async () => {
    setClaiming(true);
    try {
      const result = await cloudFunctionsService.claimReferralReward();
      if (result.success) void play('claim');
      showToast(
        translateServerMessage(result.success ? result.message : result.error || result.message),
        result.success ? 'success' : 'error'
      );
    } finally {
      setClaiming(false);
    }
  };

  return (
    <div
      className={`w-full border-t border-white/10 ${
        compact ? 'pt-3 space-y-2' : 'pt-4 space-y-3'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs sm:text-sm font-display font-bold text-white">
            {t('shop.referralTitle')}
          </p>
          {!compact && (
            <p className="text-xs text-slate-400 mt-0.5">{t('shop.referralBody')}</p>
          )}
        </div>
        <Badge variant="purple" className="shrink-0 text-[9px] sm:text-xs">
          {referralPoints}/{REFERRAL_POINTS_FOR_REWARD}{' '}
          <span className="hidden sm:inline">{t('bank.referralPointsUnit')}</span>
          <span className="sm:hidden">PTS</span>
        </Badge>
      </div>

      {compact && (
        <p className="text-[10px] sm:text-xs text-slate-500 leading-snug">{t('shop.referralBody')}</p>
      )}

      <div className="flex gap-1.5">
        {Array.from({ length: REFERRAL_POINTS_FOR_REWARD }, (_, i) => (
          <span
            key={i}
            className={`h-2 flex-1 rounded-full border transition-colors ${
              i < referralPoints
                ? 'bg-purple-500/80 border-purple-400/60 shadow-[0_0_8px_rgba(168,85,247,0.3)]'
                : 'bg-slate-900/60 border-white/10'
            }`}
          />
        ))}
      </div>

      {hasReferralLink ? (
        <div className="flex flex-col sm:flex-row gap-2 w-full min-w-0">
          <input readOnly value={referralLink} className={`${inputClass} w-full min-w-0`} aria-label={t('shop.referralTitle')} />
          <Button variant="ghost" size="sm" className="shrink-0 !py-1.5 !text-xs w-full sm:w-auto" onClick={handleCopy}>
            {t('shop.copyLink')}
          </Button>
        </div>
      ) : (
        <p className="text-[10px] sm:text-xs text-slate-500">{t('shop.referralNoNickname')}</p>
      )}

      <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2">
        <Button
          variant="primary"
          size="sm"
          className="!py-1.5 !text-xs w-full sm:w-auto"
          loading={claiming}
          disabled={!canClaimSpark}
          onClick={handleClaim}
        >
          {t('bank.claimSpark', { machine: REFERRAL_REWARD_MACHINE })}
        </Button>
      </div>

      {showMyReferrals && (
        <MyReferralsSection
          compact={compact}
          visible={showMyReferrals}
          onVisitFarm={onVisitReferralFarm}
        />
      )}
    </div>
  );
};
