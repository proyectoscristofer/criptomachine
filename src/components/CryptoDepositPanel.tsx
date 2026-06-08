import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { Card } from './Card';
import { Button } from './Button';
import { CryptoNetworkIcon } from './icons/CryptoNetworkIcons';
import { cloudFunctionsService } from '../services/cloudFunctionsService';
import { useToast } from '../context/ToastContext';
import { useSound } from '../context/SoundContext';
import { useCryptoDeposits } from '../hooks/useCryptoDeposits';
import {
  CRYPTO_DEPOSIT_ASSETS,
  depositAssetLabel,
  getAssetHint,
  getDepositStatusLabel,
  isDepositActive,
  MAX_ACTIVE_CRYPTO_DEPOSITS,
  MAX_DEPOSIT_USD,
  MIN_DEPOSIT_USD,
} from '../config/cryptoDeposits';
import { translateServerMessage } from '../utils/translateServerMessage';
import type { CryptoDeposit, CryptoDepositAsset, User } from '../types';

interface CryptoDepositPanelProps {
  userData: User | null;
}

const inputClass =
  'flex-1 min-w-0 rounded-xl bg-slate-900/80 border border-white/10 px-4 py-2.5 text-white placeholder:text-slate-600 focus:outline-none focus:border-cyan-500/40 font-mono text-sm';

function formatTimeLeft(expiresAt: number, t: (key: string, opts?: Record<string, unknown>) => string): string {
  const ms = expiresAt - Date.now();
  if (ms <= 0) return t('deposit.crypto.expired');
  const mins = Math.floor(ms / 60_000);
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h}h ${m}m`;
}

function CopyRow({ label, value }: { label: string; value: string }) {
  const { t } = useTranslation();
  const { showToast } = useToast();

  const copy = () => {
    void navigator.clipboard.writeText(value);
    showToast(t('deposit.crypto.copied'), 'success');
  };

  return (
    <div className="rounded-xl bg-slate-900/60 border border-white/5 p-3">
      <p className="text-[10px] uppercase tracking-widest text-slate-500 mb-1">{label}</p>
      <div className="flex items-start gap-2">
        <code className="flex-1 text-xs text-cyan-300 break-all font-mono">{value}</code>
        <button
          type="button"
          onClick={copy}
          className="shrink-0 text-[10px] uppercase tracking-wider text-slate-400 hover:text-white px-2 py-1 rounded-lg border border-white/10"
        >
          {t('deposit.crypto.copy')}
        </button>
      </div>
    </div>
  );
}

function ActiveDepositCard({
  deposit,
  onSync,
  syncing,
}: {
  deposit: CryptoDeposit;
  onSync: (id: string) => void;
  syncing: boolean;
}) {
  const { t } = useTranslation();
  const asset = CRYPTO_DEPOSIT_ASSETS.find((a) => a.id === deposit.asset);
  const assetLabel = asset ? `${asset.label} · ${asset.network}` : depositAssetLabel(deposit.asset);
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(deposit.payAddress)}`;
  const statusLabel = deposit.credited
    ? t('deposit.crypto.creditedStatus')
    : getDepositStatusLabel(deposit.paymentStatus);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-cyan-500/20 bg-slate-900/50 p-4 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-white font-display font-bold">
            {deposit.amountMcm.toFixed(2)} MCM
            <span className="text-slate-500 font-normal text-sm ml-2">
              (${deposit.amountUsd.toFixed(2)} USD)
            </span>
          </p>
          <p className="text-xs text-slate-500">
            {assetLabel} · {t('deposit.crypto.expiresIn', { time: formatTimeLeft(deposit.expiresAt, t) })}
          </p>
        </div>
        <span
          className={`text-xs font-medium px-2.5 py-1 rounded-full border ${
            deposit.credited
              ? 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10'
              : 'text-amber-400 border-amber-500/30 bg-amber-500/10'
          }`}
        >
          {statusLabel}
        </span>
      </div>

      {!deposit.credited && isDepositActive(deposit.paymentStatus, deposit.credited, deposit.expiresAt) && (
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="shrink-0 mx-auto sm:mx-0">
            <img
              src={qrUrl}
              alt={t('deposit.crypto.payQrAlt')}
              width={180}
              height={180}
              className="rounded-xl border border-white/10 bg-white p-2"
            />
          </div>
          <div className="flex-1 space-y-3 min-w-0">
            <CopyRow
              label={t('deposit.crypto.amountToSend', { currency: deposit.payCurrency.toUpperCase() })}
              value={String(deposit.payAmount)}
            />
            <CopyRow label={t('deposit.crypto.payAddress')} value={deposit.payAddress} />
            <p className="text-xs text-slate-500 leading-relaxed">
              {t('deposit.crypto.sendExact', {
                asset: asset?.label ?? 'USDT',
                network: deposit.network,
              })}
            </p>
            <Button
              variant="secondary"
              size="sm"
              loading={syncing}
              onClick={() => onSync(deposit.id)}
            >
              {t('deposit.crypto.verifyPayment')}
            </Button>
          </div>
        </div>
      )}

      {deposit.credited && (
        <p className="text-sm text-emerald-400/90">
          {t('deposit.crypto.creditedWallet', { amount: deposit.amountMcm.toFixed(2) })}
        </p>
      )}
    </motion.div>
  );
}

export const CryptoDepositPanel: React.FC<CryptoDepositPanelProps> = ({ userData }) => {
  const { t } = useTranslation();
  const uid = userData?.uid;
  const { data: deposits, loading } = useCryptoDeposits(uid);
  const { showToast } = useToast();
  const { play } = useSound();

  const [asset, setAsset] = useState<CryptoDepositAsset>('TRX');
  const [amount, setAmount] = useState('50');
  const [creating, setCreating] = useState(false);
  const [syncingId, setSyncingId] = useState<string | null>(null);
  const [sandboxMode, setSandboxMode] = useState(false);
  const [minPerAsset, setMinPerAsset] = useState<Partial<Record<CryptoDepositAsset, number>>>({});

  const effectiveMin = minPerAsset[asset] ?? MIN_DEPOSIT_USD;

  useEffect(() => {
    void cloudFunctionsService.getCryptoPaymentConfig().then((res) => {
      if (!res.success || !res.data) return;
      if (res.data.sandbox) setSandboxMode(true);
      if (res.data.minPerAsset && typeof res.data.minPerAsset === 'object') {
        setMinPerAsset(res.data.minPerAsset as Partial<Record<CryptoDepositAsset, number>>);
      } else if (typeof res.data.minDepositUsd === 'number') {
        setMinPerAsset({
          TRX: res.data.minDepositUsd,
          USDT_BSC: res.data.minDepositUsd,
          USDT_TRC20: res.data.minDepositUsd,
          BTC: res.data.minDepositUsd,
        });
      }
    });
  }, []);

  const activeDeposits = useMemo(
    () =>
      deposits.filter((d) =>
        isDepositActive(d.paymentStatus, d.credited, d.expiresAt)
      ),
    [deposits]
  );

  const recentDeposits = useMemo(
    () => deposits.filter((d) => !isDepositActive(d.paymentStatus, d.credited, d.expiresAt)).slice(0, 5),
    [deposits]
  );

  const hasActiveDeposit = activeDeposits.length >= MAX_ACTIVE_CRYPTO_DEPOSITS;

  const handleCreate = useCallback(async () => {
    if (hasActiveDeposit) {
      showToast(t('deposit.crypto.oneDepositAtATime'), 'error');
      return;
    }

    const amountUsd = parseFloat(amount.replace(',', '.'));
    if (!Number.isFinite(amountUsd) || amountUsd < effectiveMin || amountUsd > MAX_DEPOSIT_USD) {
      showToast(t('deposit.crypto.amountRange', { min: effectiveMin, max: MAX_DEPOSIT_USD }), 'error');
      return;
    }

    setCreating(true);
    const result = await cloudFunctionsService.createCryptoDeposit({ asset, amountUsd });
    setCreating(false);

    if (result.success) {
      void play('claim');
      showToast(t('deposit.crypto.created'), 'success');
    } else {
      showToast(translateServerMessage(result.error || result.message), 'error');
    }
  }, [amount, asset, effectiveMin, hasActiveDeposit, play, showToast, t]);

  const handleSync = useCallback(
    async (depositId: string) => {
      setSyncingId(depositId);
      const result = await cloudFunctionsService.syncCryptoDeposit(depositId);
      setSyncingId(null);

      if (result.success && result.data?.credited) {
        void play('claim');
        showToast(t('deposit.crypto.credited'), 'success');
      } else if (result.success) {
        showToast(t('deposit.crypto.pending'), 'info');
      } else {
        showToast(translateServerMessage(result.error || result.message), 'error');
      }
    },
    [play, showToast, t]
  );

  if (!uid) return null;

  return (
    <Card glow="cyan" className="border-cyan-500/20">
      <div className="space-y-5">
        <div>
          <p className="text-[10px] uppercase tracking-widest text-cyan-500/80 font-display mb-1">
            {t('deposit.crypto.realRecharge')}
          </p>
          <h3 className="font-display font-bold text-white text-lg mb-1">{t('deposit.crypto.title')}</h3>
          {sandboxMode && (
            <div className="mb-3 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
              {t('deposit.crypto.sandboxWarning')}
            </div>
          )}
          <p className="text-slate-500 text-sm">{t('deposit.crypto.body')}</p>
        </div>

        {hasActiveDeposit && (
          <p className="text-xs text-amber-300/90 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2">
            {t('deposit.crypto.oneDepositAtATime')}
          </p>
        )}

        {!hasActiveDeposit && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          {CRYPTO_DEPOSIT_ASSETS.map((a) => {
            const selected = asset === a.id;
            return (
              <button
                key={a.id}
                type="button"
                onClick={() => setAsset(a.id)}
                className={`flex items-center gap-3 rounded-xl px-3 py-3 text-left border transition-all ${
                  selected
                    ? 'border-cyan-500/60 bg-cyan-500/10 shadow-[0_0_20px_rgba(34,211,238,0.12)]'
                    : 'border-white/10 bg-slate-900/30 text-slate-400 hover:border-white/25 hover:bg-slate-900/50'
                }`}
              >
                <CryptoNetworkIcon assetId={a.id} size={44} />
                <div className="min-w-0 flex-1">
                  <p
                    className={`font-display font-bold text-sm leading-tight ${
                      selected ? 'text-cyan-200' : 'text-white'
                    }`}
                  >
                    {a.label}
                  </p>
                  <p className="text-[11px] font-medium text-slate-400 mt-0.5">{a.network}</p>
                  <p className="text-[10px] text-slate-500 mt-0.5 truncate">{getAssetHint(a.id)}</p>
                </div>
              </button>
            );
          })}
        </div>
        )}

        {!hasActiveDeposit && (
        <>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            inputMode="decimal"
            placeholder={t('deposit.crypto.amountPlaceholder', { min: effectiveMin, max: MAX_DEPOSIT_USD })}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className={inputClass}
          />
          <Button loading={creating} onClick={handleCreate} size="sm">
            {t('deposit.crypto.createDeposit')}
          </Button>
        </div>
        {effectiveMin > MIN_DEPOSIT_USD && (
          <p className="text-[11px] text-amber-400/90 -mt-2">
            {t('deposit.crypto.minForAsset', {
              asset: depositAssetLabel(asset),
              min: effectiveMin,
            })}
          </p>
        )}
        </>
        )}

        <AnimatePresence mode="popLayout">
          {activeDeposits.length > 0 && (
            <div className="space-y-3">
              <h4 className="text-sm font-display font-bold text-white">{t('deposit.crypto.pendingPayments')}</h4>
              {activeDeposits.map((d) => (
                <ActiveDepositCard
                  key={d.id}
                  deposit={d}
                  onSync={handleSync}
                  syncing={syncingId === d.id}
                />
              ))}
            </div>
          )}
        </AnimatePresence>

        {!loading && recentDeposits.length > 0 && (
          <div className="border-t border-white/5 pt-4">
            <h4 className="text-sm font-display font-bold text-white mb-3">{t('deposit.crypto.recentHistory')}</h4>
            <ul className="space-y-2">
              {recentDeposits.map((d) => (
                <li
                  key={d.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-900/40 border border-white/5 px-3 py-2 text-sm"
                >
                  <span className="text-slate-300">
                    {d.amountMcm.toFixed(2)} MCM · {depositAssetLabel(d.asset)}
                  </span>
                  <span className={d.credited ? 'text-emerald-400' : 'text-slate-500'}>
                    {d.credited ? t('deposit.crypto.creditedStatus') : getDepositStatusLabel(d.paymentStatus)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Card>
  );
};

export default CryptoDepositPanel;
