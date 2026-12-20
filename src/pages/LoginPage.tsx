import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { GameShell } from '../components/layout/GameShell';
import { Button, HudSegmentButton } from '../components/Button';
import { isSupabaseConfigured } from '../config/supabase';
import { validateEmailPassword } from '../auth/supabaseAuth';
import { DeviceModeToggle } from '../components/ui/DeviceModeToggle';
import { PerformanceModeToggle } from '../components/ui/PerformanceModeToggle';
import { McmLogo } from '../components/branding/McmLogo';
import {
  clearStoredReferralNickname,
  captureReferralFromUrl,
  getStoredReferralNickname,
  isReferralFieldLocked,
  normalizeReferralNickname,
  readReferralFromUrl,
  readRegisterIntentFromUrl,
  setReferralFieldLocked,
  setStoredReferralNickname,
} from '../utils/referralStorage';
import { PlayerManualModal, PlayerManualTrigger } from '../components/manual/PlayerManualModal';
import { BugReportModal } from '../components/BugReportModal';
import ElectricBorder from '../components/effects/ElectricBorder';
import { usePerformanceMode } from '../hooks/usePerformanceMode';
import { LEGAL_PRIVACY_PATH, LEGAL_TERMS_PATH } from '../config/legalRoutes';
import { whitepaperUrl } from '../config/whitepaperRoute';
import { cloudFunctionsService } from '../services/cloudFunctionsService';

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
  const [tab, setTab] = useState<AuthTab>(() => (readRegisterIntentFromUrl() ? 'register' : 'login'));
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [referralLocked, setReferralLocked] = useState(() => isReferralFieldLocked());
  const [referral, setReferral] = useState(() => {
    const fromUrl = readReferralFromUrl();
    if (fromUrl) return fromUrl;
    if (isReferralFieldLocked()) return getStoredReferralNickname() ?? '';
    return getStoredReferralNickname() ?? '';
  });
  const [emailLoading, setEmailLoading] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [manualOpen, setManualOpen] = useState(false);
  const [bugReportOpen, setBugReportOpen] = useState(false);
  const [referralPromoActive, setReferralPromoActive] = useState(false);

  const { isLow } = usePerformanceMode();
  const supabaseReady = isSupabaseConfigured();
  const showCloud = supabaseReady;
  const showDemo = true;
  const showConfigHint = !supabaseReady;
  const displayError = localError || authError;
  const busy = emailLoading;
  const isRegister = tab === 'register';

  useEffect(() => {
    const captured = captureReferralFromUrl();
    if (captured) {
      setReferral(captured);
      setReferralLocked(true);
      setTab('register');
    } else if (readRegisterIntentFromUrl()) {
      setTab('register');
    }
  }, []);

  useEffect(() => {
    if (!isRegister) {
      setReferralPromoActive(false);
      return;
    }
    const normalized = normalizeReferralNickname(referral);
    if (!normalized) {
      setReferralPromoActive(false);
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(() => {
      void cloudFunctionsService.checkReferralFirstPurchasePromo(normalized).then((res) => {
        if (!cancelled) {
          setReferralPromoActive(!!res.data?.eligible);
        }
      });
    }, 400);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [referral, isRegister]);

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
        setReferralFieldLocked(false);
        setReferralLocked(false);
      } else {
        await loginWithEmail(email, password);
      }
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : t('auth.login.accessFailed'));
    } finally {
      setEmailLoading(false);
    }
  };

  const loginPanelBody = (
    <>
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
          <div className="mcm-hud-segment">
            <HudSegmentButton
              compact
              active={tab === 'login'}
              onClick={() => switchTab('login')}
            >
              {t('auth.login.tabLogin')}
            </HudSegmentButton>
            <HudSegmentButton
              compact
              active={tab === 'register'}
              onClick={() => switchTab('register')}
            >
              {t('auth.login.tabRegister')}
            </HudSegmentButton>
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
                    onChange={(e) => {
                      if (!referralLocked) setReferral(e.target.value);
                    }}
                    readOnly={referralLocked}
                    className={`mcm-login-input${referralLocked ? ' opacity-90 cursor-default' : ''}`}
                    placeholder={t('auth.login.referralPlaceholder')}
                    disabled={busy}
                    maxLength={16}
                    spellCheck={false}
                    aria-readonly={referralLocked}
                  />
                  {referralLocked && (
                    <span className="mt-1 block text-[10px] text-cyan-400/80 leading-snug">
                      {t('auth.login.referralLockedHint')}
                    </span>
                  )}
                  {referralPromoActive && (
                    <span className="mt-2 inline-flex items-center rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1 text-[10px] font-display font-bold text-emerald-200">
                      {t('auth.login.referralFirstPurchaseDiscountActive')}
                    </span>
                  )}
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

      <nav className="mcm-login-legal-links" aria-label={t('auth.login.legalNavAria')}>
        <a href={whitepaperUrl()}>{t('auth.login.whitepaperLink')}</a>
        <span aria-hidden="true">·</span>
        <a href={LEGAL_TERMS_PATH}>{t('auth.login.termsLink')}</a>
        <span aria-hidden="true">·</span>
        <a href={LEGAL_PRIVACY_PATH}>{t('auth.login.privacyLink')}</a>
      </nav>

      <div className="mt-3 flex justify-center">
        <button
          type="button"
          onClick={() => setBugReportOpen(true)}
          className="text-[11px] text-slate-500 hover:text-amber-300/90 underline-offset-2 hover:underline transition-colors"
        >
          {t('auth.bugReport.openButton')}
        </button>
      </div>
    </>
  );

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
            <p className="mcm-login-hero-tagline text-sm max-w-sm mb-5 leading-relaxed">
              {t('auth.login.heroTagline')}
            </p>
          </motion.aside>

          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.05 }}
            className="mcm-login-panel-outer"
          >
            {isLow ? (
              <section
                className="mcm-login-panel mcm-glass border border-white/10"
                aria-labelledby="login-heading"
              >
                {loginPanelBody}
              </section>
            ) : (
              <ElectricBorder
                color="#b37dff"
                speed={0.1}
                chaos={0.16}
                borderRadius={16}
                className="mcm-login-panel-border"
              >
                <section className="mcm-login-panel mcm-glass" aria-labelledby="login-heading">
                  {loginPanelBody}
                </section>
              </ElectricBorder>
            )}
          </motion.div>
        </div>
      </div>

      <PlayerManualModal open={manualOpen} onClose={() => setManualOpen(false)} />
      <BugReportModal open={bugReportOpen} onClose={() => setBugReportOpen(false)} />
    </GameShell>
  );
};
