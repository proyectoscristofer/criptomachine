import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { GameShell } from '../components/layout/GameShell';
import { Button } from '../components/Button';
import { isFirebaseConfigured } from '../config/firebase';
import { validateEmailPassword } from '../auth/emailAuth';
import { DeviceModeToggle } from '../components/ui/DeviceModeToggle';
import { PerformanceModeToggle } from '../components/ui/PerformanceModeToggle';
import { McmLogo } from '../components/branding/McmLogo';
import {
  clearStoredReferralNickname,
  getStoredReferralNickname,
  normalizeReferralNickname,
  readReferralFromUrl,
  setStoredReferralNickname,
} from '../utils/referralStorage';
import { PlayerManualModal, PlayerManualTrigger } from '../components/manual/PlayerManualModal';

const MIN_PASSWORD_LENGTH = 6;

type AuthTab = 'login' | 'register';

export const LoginPage: React.FC = () => {
  const { t } = useTranslation();
  const {
    loginWithEmail,
    registerWithEmail,
    loginAsLocalDemo,
    authError,
    clearAuthError,
  } = useAuth();
  const [tab, setTab] = useState<AuthTab>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [referral, setReferral] = useState(
    () => readReferralFromUrl() ?? getStoredReferralNickname() ?? ''
  );
  const [emailLoading, setEmailLoading] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [manualOpen, setManualOpen] = useState(false);

  const firebaseReady = isFirebaseConfigured();
  const showCloud = firebaseReady;
  const showDemo = true;
  const showConfigHint = !firebaseReady;
  const displayError = localError || authError;
  const busy = emailLoading;
  const isRegister = tab === 'register';

  const switchTab = (next: AuthTab) => {
    setTab(next);
    setLocalError(null);
    clearAuthError();
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearAuthError();
    setLocalError(null);
    const validation = validateEmailPassword(
      email,
      password,
      isRegister ? confirmPassword : undefined
    );
    if (validation) {
      setLocalError(validation);
      return;
    }

    if (isRegister) {
      if (referral.trim()) {
        const normalized = normalizeReferralNickname(referral);
        if (!normalized) {
          setLocalError(t('auth.login.referralInvalid'));
          return;
        }
        setStoredReferralNickname(normalized);
      } else {
        clearStoredReferralNickname();
      }
    }

    setEmailLoading(true);
    try {
      if (isRegister) {
        await registerWithEmail(email, password);
      } else {
        await loginWithEmail(email, password);
      }
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : t('auth.login.accessFailed'));
    } finally {
      setEmailLoading(false);
    }
  };

  return (
    <GameShell lockViewport>
      <div className="mcm-login-screen">
        <div className="mcm-login-inner">
          <motion.aside
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.35 }}
            className="mcm-login-hero-desktop"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-500/25 bg-cyan-500/10 px-3 py-1 text-[10px] font-mono uppercase tracking-widest text-cyan-300 mb-4">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              {t('auth.login.secureBadge')}
            </div>

            <McmLogo
              size={80}
              className="border border-cyan-500/35 shadow-[var(--shadow-neon-cyan)] mb-4"
            />

            <h1 className="font-display text-3xl font-bold text-white leading-tight mb-2">
              {t('app.brand')}
            </h1>
            <p className="text-slate-400 text-sm max-w-sm mb-5 leading-relaxed">
              {t('auth.login.heroTagline')}
            </p>

            <ul className="grid gap-2 max-w-sm text-sm text-slate-400">
              <li className="flex items-center gap-2">
                <span>⛏️</span> {t('auth.login.heroBullet1')}
              </li>
              <li className="flex items-center gap-2">
                <span>⚡</span> {t('auth.login.heroBullet2')}
              </li>
              <li className="flex items-center gap-2">
                <span>☁️</span> {t('auth.login.heroBullet3')}
              </li>
            </ul>
          </motion.aside>

          <motion.section
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.05 }}
            className="mcm-login-panel mcm-glass border border-white/10 shadow-[var(--shadow-neon-cyan)]"
            aria-labelledby="login-heading"
          >
            <header className="mcm-login-panel-head">
              <div className="mcm-login-brand-row">
                <McmLogo size={36} className="mcm-login-brand-icon-sm border border-cyan-500/35 shadow-[var(--shadow-neon-cyan)]" />
                <div className="min-w-0">
                  <p className="font-display font-bold text-white text-sm leading-tight lg:hidden">
                    {t('app.brand')}
                  </p>
                  <h2
                    id="login-heading"
                    className="font-display text-base sm:text-lg font-bold text-white leading-tight"
                  >
                    {isRegister ? t('auth.login.createAccount') : t('auth.login.signIn')}
                  </h2>
                </div>
              </div>
            </header>

            <div className="mcm-login-body">
              {showCloud && (
                <div className="mcm-login-tabs flex rounded-lg bg-black/40 border border-white/10 p-0.5">
                  <button
                    type="button"
                    onClick={() => switchTab('login')}
                    className={`flex-1 rounded-md py-1.5 text-xs font-semibold transition-colors ${
                      tab === 'login'
                        ? 'bg-cyan-500/20 text-cyan-300'
                        : 'text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    {t('auth.login.tabLogin')}
                  </button>
                  <button
                    type="button"
                    onClick={() => switchTab('register')}
                    className={`flex-1 rounded-md py-1.5 text-xs font-semibold transition-colors ${
                      tab === 'register'
                        ? 'bg-cyan-500/20 text-cyan-300'
                        : 'text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    {t('auth.login.tabRegister')}
                  </button>
                </div>
              )}

              {displayError && (
                <div
                  role="alert"
                  className="mcm-login-alert rounded-lg border border-red-500/30 bg-red-500/10 px-2.5 py-1.5 text-xs text-red-200"
                >
                  {displayError}
                </div>
              )}

              {showConfigHint && (
                <div className="mcm-login-alert rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-[11px] text-amber-100/90">
                  {t('auth.login.firebaseHint')}{' '}
                  <code className="font-mono text-amber-200">.env.local</code>
                </div>
              )}

              <div className="mcm-login-settings">
                <DeviceModeToggle compact />
                <PerformanceModeToggle compact />
                <PlayerManualTrigger onClick={() => setManualOpen(true)} />
              </div>

              <div className="mcm-login-actions">
                {showCloud && (
                  <form onSubmit={handleEmailSubmit} className="mcm-login-fields">
                    <label className="mcm-login-field">
                      <span className="mcm-login-label">{t('auth.login.email')}</span>
                      <input
                        type="email"
                        autoComplete="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="mcm-login-input"
                        placeholder={t('auth.login.emailPlaceholder')}
                        disabled={busy}
                      />
                    </label>
                    <label className="mcm-login-field">
                      <span className="mcm-login-label">{t('auth.login.password')}</span>
                      <input
                        type="password"
                        autoComplete={isRegister ? 'new-password' : 'current-password'}
                        required
                        minLength={MIN_PASSWORD_LENGTH}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="mcm-login-input"
                        placeholder={t('auth.login.passwordPlaceholder', { min: MIN_PASSWORD_LENGTH })}
                        disabled={busy}
                      />
                    </label>
                    {isRegister && (
                      <label className="mcm-login-field mcm-login-field--full">
                        <span className="mcm-login-label">{t('auth.login.confirm')}</span>
                        <input
                          type="password"
                          autoComplete="new-password"
                          required
                          minLength={MIN_PASSWORD_LENGTH}
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          className="mcm-login-input"
                          placeholder={t('auth.login.confirmPlaceholder')}
                          disabled={busy}
                        />
                      </label>
                    )}
                    {isRegister && (
                      <label className="mcm-login-field mcm-login-field--full">
                        <span className="mcm-login-label">{t('auth.login.referral')}</span>
                        <input
                          type="text"
                          autoComplete="off"
                          value={referral}
                          onChange={(e) => setReferral(e.target.value)}
                          className="mcm-login-input"
                          placeholder={t('auth.login.referralPlaceholder')}
                          disabled={busy}
                          maxLength={16}
                          spellCheck={false}
                        />
                      </label>
                    )}
                    <div className="mcm-login-field mcm-login-field--full">
                      <Button
                        type="submit"
                        fullWidth
                        size="sm"
                        variant="primary"
                        loading={emailLoading}
                        disabled={busy}
                      >
                        {isRegister ? t('auth.login.submitRegister') : t('auth.login.submitLogin')}
                      </Button>
                    </div>
                  </form>
                )}

                {showCloud && showDemo && <p className="mcm-login-divider">{t('auth.login.or')}</p>}

                {showDemo && (
                  <Button
                    fullWidth
                    size="sm"
                    variant="secondary"
                    onClick={loginAsLocalDemo}
                    disabled={busy}
                  >
                    {t('auth.login.localMode')}
                  </Button>
                )}
              </div>
            </div>

            <p className="mcm-login-footnote">{t('auth.login.footnote')}</p>
          </motion.section>
        </div>
      </div>

      <PlayerManualModal open={manualOpen} onClose={() => setManualOpen(false)} />
    </GameShell>
  );
};
