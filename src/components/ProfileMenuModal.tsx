import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { ModalPortal } from './ui/ModalPortal';
import { Button } from './Button';
import { ReferralProgramPanel } from './ReferralProgramPanel';
import { formatNationalityLabel } from '../utils/formatNationality';
import type { User } from '../types';

interface ProfileMenuModalProps {
  open: boolean;
  onClose: () => void;
  userData: User | null;
  email?: string | null;
  isLocalMode: boolean;
  farmMachineCount: number;
  onVisitReferralFarm: (nickname: string) => void;
  onLogout: () => void;
}

export const ProfileMenuModal: React.FC<ProfileMenuModalProps> = ({
  open,
  onClose,
  userData,
  email,
  isLocalMode,
  farmMachineCount,
  onVisitReferralFarm,
  onLogout,
}) => {
  const { t } = useTranslation();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  const title = userData?.nickname?.trim() || t('nav.profileMenu');

  return (
    <ModalPortal>
      <AnimatePresence>
        {open && (
          <div className="mcm-modal-shell mcm-settings-modal-shell items-center justify-center p-3 sm:p-4">
            <motion.button
              type="button"
              aria-label={t('ui.common.close')}
              className="mcm-modal-overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={title}
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, y: 6 }}
              transition={{ type: 'spring', stiffness: 380, damping: 32 }}
              className="mcm-modal-panel mcm-settings-modal-panel relative w-full sm:max-w-lg flex flex-col rounded-2xl border border-purple-500/25 bg-[#0a0f1e]/98 shadow-[0_0_48px_rgba(168,85,247,0.12)]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="shrink-0 flex items-center justify-between gap-3 px-4 sm:px-5 pt-4 pb-2">
                <h2 className="font-display text-base font-bold text-white min-w-0 truncate">{title}</h2>
                <button
                  type="button"
                  onClick={onClose}
                  className="w-8 h-8 shrink-0 rounded-lg border border-white/10 text-slate-400 hover:text-white hover:border-white/25 transition-colors"
                  aria-label={t('ui.common.close')}
                >
                  ×
                </button>
              </div>

              <div className="mcm-modal-panel-scroll flex-1 min-h-0 px-4 sm:px-5 pb-4">
                <div className="mcm-glass rounded-xl p-3 sm:p-4 space-y-3">
                  <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-4">
                    <div className="min-w-0 flex-1">
                      {userData?.nickname && (
                        <p className="text-sm text-white font-display font-bold truncate">
                          {userData.nickname}
                        </p>
                      )}
                      {email && (
                        <p className="text-xs sm:text-sm text-slate-400 font-mono truncate max-w-full">
                          {email}
                        </p>
                      )}
                      {userData?.nationality && (
                        <p className="text-[10px] text-slate-500 mt-0.5">
                          {formatNationalityLabel(userData.nationality, t)}
                        </p>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="w-full sm:w-auto shrink-0"
                      onClick={() => {
                        onLogout();
                        onClose();
                      }}
                    >
                      {isLocalMode ? t('dashboard.restartGame') : t('dashboard.logout')}
                    </Button>
                  </div>

                  <ReferralProgramPanel
                    compact
                    showMyReferrals={false}
                    userData={userData}
                    farmMachineCount={farmMachineCount}
                    onVisitReferralFarm={(nickname) => {
                      onVisitReferralFarm(nickname);
                      onClose();
                    }}
                  />
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </ModalPortal>
  );
};
