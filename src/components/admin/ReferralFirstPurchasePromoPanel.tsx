import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../Button';
import { cloudFunctionsService } from '../../services/cloudFunctionsService';
import type { ReferralFirstPurchasePromoUser } from '../../types/referralFirstPurchasePromo';

function formatDate(ts: number): string {
  if (!ts) return '—';
  return new Date(ts).toLocaleString();
}

export function ReferralFirstPurchasePromoPanel() {
  const { t } = useTranslation();
  const [users, setUsers] = useState<ReferralFirstPurchasePromoUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [nicknameInput, setNicknameInput] = useState('');
  const [adding, setAdding] = useState(false);
  const [removingUid, setRemovingUid] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    const res = await cloudFunctionsService.getReferralFirstPurchasePromoAdmin();
    setLoading(false);
    if (!res.success || !res.data) {
      return;
    }
    setUsers(res.data.users);
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const summary = useMemo(
    () => t('admin.referralFirstPurchasePromo.summary', { total: users.length }),
    [t, users.length]
  );

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const nickname = nicknameInput.trim();
    if (!nickname) return;

    setAdding(true);
    setActionMessage(null);
    const res = await cloudFunctionsService.addReferralFirstPurchasePromoUser(nickname);
    setAdding(false);

    if (!res.success || !res.data) {
      setActionMessage({
        type: 'error',
        text: res.error ?? res.message ?? t('admin.referralFirstPurchasePromo.errors.addFailed'),
      });
      return;
    }

    setUsers((prev) => [res.data!, ...prev.filter((u) => u.uid !== res.data!.uid)]);
    setNicknameInput('');
    setActionMessage({
      type: 'success',
      text: t('admin.referralFirstPurchasePromo.added', { nickname: res.data.nickname }),
    });
  };

  const handleRemove = async (uid: string) => {
    setRemovingUid(uid);
    setActionMessage(null);
    const res = await cloudFunctionsService.removeReferralFirstPurchasePromoUser(uid);
    setRemovingUid(null);

    if (!res.success) {
      setActionMessage({
        type: 'error',
        text: res.error ?? res.message ?? t('admin.referralFirstPurchasePromo.errors.removeFailed'),
      });
      return;
    }

    setUsers((prev) => prev.filter((u) => u.uid !== uid));
    setActionMessage({
      type: 'success',
      text: t('admin.referralFirstPurchasePromo.removed'),
    });
  };

  return (
    <section className="shrink-0 flex flex-col gap-4 rounded-2xl border border-emerald-500/20 bg-mcm-surface/60 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg text-emerald-300">
            {t('admin.referralFirstPurchasePromo.title')}
          </h2>
          <p className="text-xs text-slate-500 mt-1">{t('admin.referralFirstPurchasePromo.subtitle')}</p>
          {!loading && <p className="text-[11px] text-slate-400 mt-2">{summary}</p>}
        </div>
        <Button variant="ghost" size="sm" loading={loading} onClick={() => void loadUsers()}>
          {t('admin.referralFirstPurchasePromo.refresh')}
        </Button>
      </div>

      {actionMessage && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm ${
            actionMessage.type === 'success'
              ? 'border-emerald-500/30 bg-emerald-950/30 text-emerald-300'
              : 'border-red-500/30 bg-red-950/30 text-red-300'
          }`}
        >
          {actionMessage.text}
        </div>
      )}

      <form onSubmit={(e) => void handleAdd(e)} className="flex flex-wrap items-end gap-2">
        <label className="flex flex-col gap-1 min-w-[200px] flex-1">
          <span className="text-[10px] uppercase tracking-wider text-slate-500">
            {t('admin.referralFirstPurchasePromo.nicknameLabel')}
          </span>
          <input
            type="text"
            value={nicknameInput}
            onChange={(e) => setNicknameInput(e.target.value)}
            placeholder={t('admin.referralFirstPurchasePromo.nicknamePlaceholder')}
            maxLength={16}
            className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"
            disabled={adding}
          />
        </label>
        <Button type="submit" variant="primary" size="sm" loading={adding} disabled={!nicknameInput.trim()}>
          {t('admin.referralFirstPurchasePromo.add')}
        </Button>
      </form>

      <div className="overflow-x-auto rounded-xl border border-white/10">
        <table className="w-full min-w-[520px] text-sm border-separate border-spacing-0">
          <thead>
            <tr className="text-left text-[10px] uppercase tracking-wider text-slate-500">
              <th className="px-3 py-2 border-b border-white/10">{t('admin.referralFirstPurchasePromo.colNickname')}</th>
              <th className="px-3 py-2 border-b border-white/10">{t('admin.referralFirstPurchasePromo.colAdded')}</th>
              <th className="px-3 py-2 border-b border-white/10 w-28" />
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={3} className="px-3 py-6 text-center text-slate-500">
                  {t('admin.loadingUsers')}
                </td>
              </tr>
            ) : users.length === 0 ? (
              <tr>
                <td colSpan={3} className="px-3 py-6 text-center text-slate-500">
                  {t('admin.referralFirstPurchasePromo.empty')}
                </td>
              </tr>
            ) : (
              users.map((user) => (
                <tr key={user.uid} className="border-b border-white/5 hover:bg-white/[0.02]">
                  <td className="px-3 py-2 font-display font-bold text-white">{user.nickname}</td>
                  <td className="px-3 py-2 text-slate-400 text-xs">{formatDate(user.addedAt)}</td>
                  <td className="px-3 py-2 text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="!text-red-300/90 !border-red-500/25"
                      loading={removingUid === user.uid}
                      onClick={() => void handleRemove(user.uid)}
                    >
                      {t('admin.referralFirstPurchasePromo.remove')}
                    </Button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
