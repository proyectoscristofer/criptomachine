import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Button } from '../Button';
import { ModalPortal } from '../ui/ModalPortal';
import { PlayerManualModal } from '../manual/PlayerManualModal';
import { NATIONALITY_IDS } from '../../config/nationalities';
import {
  validateBirthdate,
  validateNationality,
  validateNickname,
} from '../../utils/profileValidation';
import { useAuth } from '../../context/AuthContext';
import { saveUserProfile } from '../../services/userProfileService';
import { translateServerMessage } from '../../utils/translateServerMessage';

interface ProfileSetupModalProps {
  open: boolean;
}

type SetupPhase = 'form' | 'success';

export const ProfileSetupModal: React.FC<ProfileSetupModalProps> = ({ open }) => {
  const { t } = useTranslation();
  const { currentUser, logout } = useAuth();
  const [phase, setPhase] = useState<SetupPhase>('form');
  const [dismissed, setDismissed] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const [nickname, setNickname] = useState('');
  const [birthdate, setBirthdate] = useState('');
  const [nationality, setNationality] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const visible = (open || phase === 'success') && !dismissed;

  useEffect(() => {
    if (open) {
      setPhase('form');
      setDismissed(false);
      setError(null);
    }
  }, [open]);

  useEffect(() => {
    if (!visible) return;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [visible]);

  if (!visible) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const nickErr = validateNickname(nickname);
    const birthErr = validateBirthdate(birthdate);
    const natErr = validateNationality(nationality);
    const first = nickErr || birthErr || natErr;
    if (first) {
      setError(first);
      return;
    }

    if (!currentUser) {
      setError(t('onboarding.profile.sessionExpired'));
      return;
    }

    setLoading(true);
    try {
      const result = await saveUserProfile(
        {
          nickname: nickname.trim(),
          birthdate,
          nationality,
        },
        currentUser.uid
      );
      if (!result.success) {
        setError(
          translateServerMessage(result.error || result.message || t('onboarding.profile.saveFailed'))
        );
      } else {
        setPhase('success');
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? translateServerMessage(err.message)
          : t('onboarding.profile.saveError')
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <ModalPortal>
        <div className="mcm-modal-shell items-center justify-center p-4 z-[300]">
          <div className="mcm-modal-overlay bg-[#030712]/90" aria-hidden />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="profile-setup-title"
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="mcm-modal-panel mcm-profile-setup-panel relative w-full max-w-md mcm-glass rounded-2xl sm:rounded-2xl border border-cyan-500/30 shadow-[0_0_40px_rgba(34,211,238,0.15)]"
          >
            {phase === 'form' ? (
              <>
                <div className="shrink-0 px-5 sm:px-6 pt-5 sm:pt-6 pb-2">
                  <p className="text-[10px] uppercase tracking-[0.2em] text-cyan-400/90 font-semibold mb-2">
                    {t('onboarding.profile.welcome')}
                  </p>
                  <h2 id="profile-setup-title" className="font-display text-xl font-bold text-white mb-1">
                    {t('onboarding.profile.title')}
                  </h2>
                  <p className="text-slate-400 text-sm leading-relaxed">
                    {t('onboarding.profile.body')}
                  </p>
                </div>

                <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
                  <div className="mcm-modal-panel-scroll flex-1 min-h-0 px-5 sm:px-6 py-4 space-y-4">
                    <label className="block">
                      <span className="text-xs text-slate-500 uppercase tracking-wider">
                        {t('onboarding.profile.nickname')}
                      </span>
                      <input
                        type="text"
                        required
                        maxLength={16}
                        autoComplete="nickname"
                        value={nickname}
                        onChange={(e) => setNickname(e.target.value)}
                        placeholder={t('onboarding.profile.nicknamePlaceholder')}
                        className="mt-1 w-full rounded-xl bg-slate-900/80 border border-white/10 px-4 py-2.5 text-white text-sm focus:border-cyan-500/50 focus:outline-none"
                        disabled={loading}
                      />
                      <span className="text-[10px] text-slate-600 mt-1 block">
                        {t('onboarding.profile.nicknameHint')}
                      </span>
                    </label>

                    <label className="block">
                      <span className="text-xs text-slate-500 uppercase tracking-wider">
                        {t('onboarding.profile.birthdate')}
                      </span>
                      <input
                        type="date"
                        required
                        value={birthdate}
                        onChange={(e) => setBirthdate(e.target.value)}
                        className="mt-1 w-full rounded-xl bg-slate-900/80 border border-white/10 px-4 py-2.5 text-white text-sm focus:border-cyan-500/50 focus:outline-none [color-scheme:dark]"
                        disabled={loading}
                      />
                    </label>

                    <label className="block">
                      <span className="text-xs text-slate-500 uppercase tracking-wider">
                        {t('onboarding.profile.nationality')}
                      </span>
                      <select
                        required
                        value={nationality}
                        onChange={(e) => setNationality(e.target.value)}
                        className="mt-1 w-full rounded-xl bg-slate-900/80 border border-white/10 px-4 py-2.5 text-white text-sm focus:border-cyan-500/50 focus:outline-none"
                        disabled={loading}
                      >
                        <option value="">{t('onboarding.profile.selectNationality')}</option>
                        {NATIONALITY_IDS.map((id) => (
                          <option key={id} value={id}>
                            {t(`nationalities.${id}`)}
                          </option>
                        ))}
                      </select>
                    </label>

                    {error && (
                      <p
                        role="alert"
                        className="text-red-300 text-xs rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2"
                      >
                        {error}
                      </p>
                    )}
                  </div>

                  <div className="mcm-profile-setup-footer shrink-0 px-5 sm:px-6 pt-2 pb-5 sm:pb-6">
                    <Button type="submit" fullWidth size="lg" loading={loading}>
                      {t('onboarding.profile.continue')}
                    </Button>
                                        <Button
                                          type="button"
                                          fullWidth
                                          size="md"
                                          variant="ghost"
                                          className="mt-2 text-slate-500 hover:text-slate-300"
                                          disabled={loading}
                                          onClick={() => void logout()}
                                        >
                                          {t('dashboard.logout')}
                                        </Button>
                                      </div>
                </form>
              </>
            ) : (
              <div className="px-5 sm:px-6 py-6 sm:py-8">
                <p className="text-[10px] uppercase tracking-[0.2em] text-emerald-400/90 font-semibold mb-2">
                  {t('onboarding.profile.registerComplete')}
                </p>
                <h2 id="profile-setup-title" className="font-display text-xl font-bold text-white mb-2">
                  {t('onboarding.profile.manualRecommendTitle')}
                </h2>
                <p className="text-slate-400 text-sm leading-relaxed mb-6">
                  {t('onboarding.profile.manualRecommendBody')}
                </p>
                <div className="flex flex-col gap-2.5">
                  <Button fullWidth size="lg" onClick={() => setManualOpen(true)}>
                    {t('onboarding.profile.viewManual')}
                  </Button>
                  <Button fullWidth size="lg" variant="secondary" onClick={() => setDismissed(true)}>
                    {t('onboarding.profile.continueToGame')}
                  </Button>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      </ModalPortal>

      <PlayerManualModal open={manualOpen} onClose={() => setManualOpen(false)} />
    </>
  );
};
