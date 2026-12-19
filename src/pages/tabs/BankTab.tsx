import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { WithdrawPanel } from '../../components/WithdrawPanel';
import { cloudFunctionsService } from '../../services/cloudFunctionsService';
import { useToast } from '../../context/ToastContext';
import { useSound } from '../../context/SoundContext';
import { isLocalSession } from '../../config/devMode';
import { translateServerMessage } from '../../utils/translateServerMessage';
import type { Withdrawal, User } from '../../types';
import { CryptoDepositPanel } from '../../components/CryptoDepositPanel';
import { CryptoNetworkIcon } from '../../components/icons/CryptoNetworkIcons';
import {
  ALLOWED_WALLETS,
  WITHDRAWAL_NETWORKS,
  normalizeWithdrawalNetwork,
  isLegacyWithdrawalNetwork,
  validateWithdrawalAddress,
  type WithdrawalNetworkId,
} from '../../config/withdrawalPayout';
import {
  REFERRAL_POINTS_FOR_REWARD,
  REFERRAL_REWARD_MACHINE,
} from '../../config/referrals';
import { canAddMachineToFarm } from '../../config/farmSlots';
import { Badge } from '../../components/ui/Badge';
import { TransactionHistoryPanel } from '../../components/TransactionHistoryPanel';
import { SendMcmPanel } from '../../components/SendMcmPanel';
import { buildReferralLink } from '../../utils/referralStorage';

interface BankTabProps {
  userData: User | null;
  withdrawalHistory?: Withdrawal[];
  farmMachineCount?: number;
}

const DEV_MCM_PRESETS = [500, 1000, 5000, 10000] as const;

function parseAmount(raw: string): number | null {
  const amount = parseFloat(raw.replace(',', '.').trim());
  if (!Number.isFinite(amount) || amount <= 0) return null;
  return amount;
}

const inputClass =
  'flex-1 rounded-xl bg-slate-900/45 backdrop-blur-sm border border-white/10 px-4 py-2.5 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-cyan-500/40';

const BankTab: React.FC<BankTabProps> = ({
  userData,
  withdrawalHistory = [],
  farmMachineCount = 0,
}) => {
  const [loading, setLoading] = useState(false);
  const [payoutSaving, setPayoutSaving] = useState(false);
  const [claimingReferral, setClaimingReferral] = useState(false);
  const [customDeposit, setCustomDeposit] = useState('');
  const [payoutNetwork, setPayoutNetwork] = useState<WithdrawalNetworkId>('BEP20');
  const [payoutAddress, setPayoutAddress] = useState('');
  const { t } = useTranslation();
  const { showToast } = useToast();
  const { play } = useSound();
  const balance = userData?.balance ?? 0;
  const referralPoints = userData?.referralPoints ?? 0;
  const referralNickname = userData?.nickname?.trim();
  const hasReferralLink = Boolean(referralNickname);
  const referralLink = referralNickname ? buildReferralLink(referralNickname) ?? '' : '';
  const farmHasSpace = canAddMachineToFarm(farmMachineCount, userData?.farmExtraSlots ?? 0);
  const canClaimSpark = referralPoints >= REFERRAL_POINTS_FOR_REWARD && farmHasSpace;
  const local = isLocalSession();

  useEffect(() => {
    const network = userData?.withdrawalNetwork;
    setPayoutNetwork(normalizeWithdrawalNetwork(network));
    if (isLegacyWithdrawalNetwork(network)) {
      setPayoutAddress('');
    } else {
      setPayoutAddress(userData?.withdrawalAddress ?? '');
    }
  }, [userData?.withdrawalNetwork, userData?.withdrawalAddress]);

  const handleClaimReferralReward = async () => {
    setClaimingReferral(true);
    try {
      const result = await cloudFunctionsService.claimReferralReward();
      if (result.success) void play('claim');
      showToast(
        translateServerMessage(result.success ? result.message : result.error || result.message),
        result.success ? 'success' : 'error'
      );
    } finally {
      setClaimingReferral(false);
    }
  };

  const handleSavePayout = async () => {
    if (!validateWithdrawalAddress(payoutNetwork, payoutAddress)) {
      showToast(t('bank.payoutInvalid'), 'error');
      return;
    }
    setPayoutSaving(true);
    try {
      const result = await cloudFunctionsService.setWithdrawalPayout(
        payoutNetwork,
        payoutAddress.trim()
      );
      showToast(
        translateServerMessage(result.success ? result.message : result.error || result.message),
        result.success ? 'success' : 'error'
      );
    } finally {
      setPayoutSaving(false);
    }
  };

  const handleAddDevMcm = async (amount: number) => {
    setLoading(true);
    try {
      const result = await cloudFunctionsService.addDevMcm(amount);
      if (result.success) void play('claim');
      showToast(
        translateServerMessage(result.success ? result.message : result.error || result.message),
        result.success ? 'success' : 'error'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCustomDeposit = async () => {
    const amount = parseAmount(customDeposit);
    if (amount == null) {
      showToast(t('bank.invalidRechargeAmount'), 'error');
      return;
    }
    await handleAddDevMcm(amount);
    setCustomDeposit('');
  };

  return (
    <div className="space-y-8">
      <SectionHeader
        title={t('bank.title')}
        subtitle={t('bank.subtitle')}
      />

      <Card glow="cyan" padding="lg" className="relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-30 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 20% 0%, rgba(34,211,238,0.4), transparent 50%), radial-gradient(circle at 80% 100%, rgba(168,85,247,0.3), transparent 50%)',
          }}
        />
        <div className="relative text-center py-4">
          <p className="text-slate-400 text-sm uppercase tracking-widest mb-2">
            {t('bank.availableBalance')}
          </p>
          <motion.p
            key={balance}
            initial={{ scale: 1.05, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="font-display text-5xl md:text-6xl font-bold text-white"
          >
            {balance.toFixed(2)}
            <span className="text-2xl text-cyan-400 ml-2">MCM</span>
          </motion.p>
        </div>
      </Card>

      {!local && <CryptoDepositPanel userData={userData} />}

      {!local && (
        <WithdrawPanel
          balance={balance}
          withdrawalHistory={withdrawalHistory}
          withdrawalNetwork={userData?.withdrawalNetwork}
          withdrawalAddress={userData?.withdrawalAddress}
          accountCreatedAt={userData?.createdAt}
          withdrawalsBlocked={userData?.withdrawalsBlocked}
          withdrawBypassNewAccountLock={userData?.withdrawBypassNewAccountLock}
          hasWithdrawPin={Boolean(userData?.withdrawPinSetAt)}
        />
      )}

      {local && (
        <Card glow="none" className="border-amber-500/30 border-dashed">
          <div className="flex flex-col gap-4">
            <div>
              <p className="text-[10px] uppercase tracking-widest text-amber-500/80 font-display mb-1">
                {t('bank.devRechargeLabel')}
              </p>
              <h3 className="font-display font-bold text-white text-lg mb-1">
                {t('bank.devRechargeTitle')}
              </h3>
              <p className="text-slate-500 text-sm">{t('bank.devRechargeBody')}</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                inputMode="decimal"
                placeholder={t('bank.rechargePlaceholder')}
                value={customDeposit}
                onChange={(e) => setCustomDeposit(e.target.value)}
                className={inputClass}
              />
              <Button
                variant="secondary"
                size="sm"
                loading={loading}
                onClick={handleCustomDeposit}
              >
                {t('bank.recharge')}
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {DEV_MCM_PRESETS.map((amount) => (
                <Button
                  key={amount}
                  variant="ghost"
                  size="sm"
                  loading={loading}
                  onClick={() => handleAddDevMcm(amount)}
                >
                  +{amount.toLocaleString()} MCM
                </Button>
              ))}
            </div>
          </div>
        </Card>
      )}

      <Card>
        <h3 className="font-display font-bold text-white mb-4">{t('bank.accountTitle')}</h3>
        <dl className="space-y-4 text-sm">
          <div className="flex justify-between gap-4 border-b border-white/5 pb-3">
            <dt className="text-slate-500">{t('bank.email')}</dt>
            <dd className="text-slate-200 font-mono text-right">{userData?.email}</dd>
          </div>
          <div className="flex justify-between gap-4 border-b border-white/5 pb-3">
            <dt className="text-slate-500">{t('bank.playerId')}</dt>
            <dd className="text-cyan-400/90 font-mono text-xs text-right break-all max-w-[60%]">
              {userData?.uid}
            </dd>
          </div>
          <div className="flex justify-between gap-4 border-b border-white/5 pb-3">
            <dt className="text-slate-500">{t('bank.status')}</dt>
            <dd className="text-emerald-400 font-medium">{t('bank.statusActive')}</dd>
          </div>

          <div className="border-b border-white/5 pb-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <dt className="text-slate-500">{t('bank.referralPoints')}</dt>
              <Badge variant="purple">
                {referralPoints}/{REFERRAL_POINTS_FOR_REWARD} {t('bank.referralPointsUnit')}
              </Badge>
            </div>
            <dd className="space-y-3">
              <p className="text-xs text-slate-400">{t('bank.referralPointsBody')}</p>
              <div className="flex gap-2">
                {Array.from({ length: REFERRAL_POINTS_FOR_REWARD }, (_, i) => (
                  <span
                    key={i}
                    className={`h-3 flex-1 rounded-full border transition-colors ${
                      i < referralPoints
                        ? 'bg-purple-500/80 border-purple-400/60 shadow-[0_0_12px_rgba(168,85,247,0.35)]'
                        : 'bg-slate-900/60 border-white/10'
                    }`}
                  />
                ))}
              </div>
              {hasReferralLink ? (
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    readOnly
                    value={referralLink}
                    className={`${inputClass} font-mono text-xs`}
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      navigator.clipboard.writeText(referralLink);
                      showToast(t('shop.linkCopied'), 'success');
                    }}
                  >
                    {t('shop.copyLink')}
                  </Button>
                </div>
              ) : (
                <p className="text-xs text-slate-500">{t('shop.referralNoNickname')}</p>
              )}
              <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                <Button
                  variant="primary"
                  size="sm"
                  loading={claimingReferral}
                  disabled={!canClaimSpark}
                  onClick={handleClaimReferralReward}
                >
                  {t('bank.claimSpark', { machine: REFERRAL_REWARD_MACHINE })}
                </Button>
                {!farmHasSpace && referralPoints >= REFERRAL_POINTS_FOR_REWARD && (
                  <p className="text-xs text-amber-400/90">{t('farm.slots.full')}</p>
                )}
              </div>
            </dd>
          </div>

          {!local && (
            <>
              <div className="border-b border-white/5 pb-4 space-y-3">
                <dt className="text-slate-500 mb-2">{t('bank.withdrawalNetwork')}</dt>
                <dd>
                  <div className="flex flex-wrap gap-2">
                    {WITHDRAWAL_NETWORKS.map((n) => {
                      const selected = payoutNetwork === n.id;
                      return (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => setPayoutNetwork(n.id)}
                          className={`inline-flex items-center gap-2 rounded-xl px-3 py-2 text-left border transition-all ${
                            selected
                              ? 'border-cyan-500/60 bg-cyan-500/10 text-cyan-200'
                              : 'border-white/10 bg-slate-900/30 text-slate-400 hover:border-white/25'
                          }`}
                        >
                          <CryptoNetworkIcon assetId={n.assetId} size={28} />
                          <span className="text-xs font-semibold">{t(n.labelKey)}</span>
                        </button>
                      );
                    })}
                  </div>
                </dd>
              </div>

              <div className="border-b border-white/5 pb-4 space-y-2">
                <dt className="text-slate-500">{t('bank.withdrawalAddress')}</dt>
                <dd className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={payoutAddress}
                    onChange={(e) => setPayoutAddress(e.target.value)}
                    placeholder={t('bank.withdrawalAddressPlaceholder')}
                    className={inputClass}
                    spellCheck={false}
                    autoComplete="off"
                  />
                  <Button
                    variant="secondary"
                    size="sm"
                    loading={payoutSaving}
                    onClick={handleSavePayout}
                  >
                    {t('bank.savePayout')}
                  </Button>
                </dd>
                <p className="text-[11px] text-slate-500">{t('bank.withdrawalAddressHint')}</p>
              </div>

              <div className="border-b border-white/5 pb-4 space-y-2">
                <dt className="text-slate-500">{t('bank.allowedWallets')}</dt>
                <dd className="flex flex-wrap gap-2">
                  {ALLOWED_WALLETS.map((w) => (
                    <span
                      key={w.id}
                      className="inline-flex items-center rounded-lg border border-purple-500/25 bg-purple-500/10 px-3 py-1.5 text-xs font-medium text-purple-200"
                    >
                      {t(w.labelKey)}
                    </span>
                  ))}
                </dd>
              </div>

              <div className="space-y-2">
                <dt className="text-slate-500">{t('bank.availableNetworks')}</dt>
                <dd className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {WITHDRAWAL_NETWORKS.map((n) => (
                    <div
                      key={n.id}
                      className="flex items-center gap-2 rounded-xl border border-white/10 bg-slate-900/30 px-3 py-2"
                    >
                      <CryptoNetworkIcon assetId={n.assetId} size={32} />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-white">{t(n.labelKey)}</p>
                        <p className="text-[10px] text-slate-500">{t(n.subtitleKey)}</p>
                      </div>
                    </div>
                  ))}
                </dd>
              </div>
            </>
          )}
        </dl>

        <div className="mt-6 pt-6 border-t border-white/5">
          <SendMcmPanel userData={userData} />
        </div>

        <div className="mt-6 pt-6 border-t border-white/5">
          <TransactionHistoryPanel
            uid={userData?.uid}
            withdrawalHistory={withdrawalHistory}
          />
        </div>
      </Card>
    </div>
  );
};

export default BankTab;
