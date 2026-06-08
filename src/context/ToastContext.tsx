import React, { createContext, useCallback, useContext, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSound } from './SoundContext';
import { translateServerMessage } from '../utils/translateServerMessage';

type ToastType = 'success' | 'error' | 'info';

interface ToastContextType {
  showToast: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextType | null>(null);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toast, setToast] = useState<{ message: string; type: ToastType } | null>(null);
  const { play } = useSound();

  const showToast = useCallback(
    (message: string, type: ToastType = 'info') => {
      if (type === 'error') void play('error');
      else if (type === 'info') void play('click');
      setToast({ message: translateServerMessage(message), type });
      window.setTimeout(() => setToast(null), 4000);
    },
    [play]
  );

  const styles =
    toast?.type === 'success'
      ? 'border-emerald-500/40 bg-emerald-500/15 shadow-[0_0_24px_rgba(52,211,153,0.25)]'
      : toast?.type === 'error'
        ? 'border-red-500/40 bg-red-500/15 shadow-[0_0_24px_rgba(248,113,113,0.2)]'
        : 'border-cyan-500/40 bg-cyan-500/15 shadow-[var(--shadow-neon-cyan)]';

  const icon =
    toast?.type === 'success' ? '✓' : toast?.type === 'error' ? '✕' : 'ℹ';

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-[100] mcm-glass px-5 py-3.5 rounded-xl border flex items-center gap-3 text-white text-sm font-medium max-w-[90vw] sm:max-w-md ${styles}`}
          >
            <span className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center text-xs shrink-0">
              {icon}
            </span>
            <span>{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return ctx;
};
