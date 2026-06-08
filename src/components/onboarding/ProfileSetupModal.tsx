import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Button } from '../Button';
import { ModalPortal } from '../ui/ModalPortal';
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

export const ProfileSetupModal: React.FC<ProfileSetupModalProps> = ({ open }) => {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const [nickname, setNickname] = useState('');
  const [birthdate, setBirthdate] = useState('');
  const [nationality, setNationality] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  if (!open) return null;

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
            </div>
          </form>
        </motion.div>
      </div>
    </ModalPortal>
  );
};
