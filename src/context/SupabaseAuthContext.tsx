/**
 * Contexto de autenticación con Supabase Auth.
 * Reemplaza AuthContext.tsx (Firebase Auth) en la migración.
 */

import React, { createContext, useContext, useEffect, useState } from 'react';
import type { User } from '../types';
import {
  SKIP_AUTH,
  DEV_PLAYER_EMAIL,
  DEV_PLAYER_UID,
  isLocalSession,
  enableLocalSession,
  disableLocalSession,
} from '../config/devMode';
import { ensureDevGame } from '../dev/devGameStore';
import { isSupabaseConfigured } from '../config/supabase';
import {
  registerWithEmailPassword,
  signInWithEmailPassword,
  signOutSupabase,
  onSupabaseAuthChange,
  type SupabaseAuthUser,
} from '../auth/supabaseAuth';
import { fetchUser, upsertUser } from '../services/supabaseDataService';
import i18n from '../i18n';

interface SupabaseAuthContextType {
  currentUser: SupabaseAuthUser | null;
  userData: User | null;
  loading: boolean;
  isLocalMode: boolean;
  authError: string | null;
  clearAuthError: () => void;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (email: string, password: string) => Promise<void>;
  loginAsLocalDemo: () => void;
  logout: () => Promise<void>;
}

const SupabaseAuthContext = createContext<SupabaseAuthContextType | null>(null);

const mockSupabaseUser = {
  uid: DEV_PLAYER_UID,
  email: DEV_PLAYER_EMAIL,
  displayName: i18n.t('auth.context.localPlayerName'),
} as SupabaseAuthUser;

async function loadUserProfile(uid: string): Promise<User | null> {
  try {
    return await fetchUser(uid);
  } catch (error) {
    throw new Error(error instanceof Error ? error.message : i18n.t('auth.context.loadProfileFailed'));
  }
}

async function bootstrapAuthenticatedUser(uid: string, email: string | null): Promise<void> {
  try {
    const existing = await fetchUser(uid);
    if (!existing) {
      const now = Date.now();
      await upsertUser({
        uid,
        email: email ?? '',
        balance: 0,
        coupons: 0,
        hasRecharged: false,
        welcomeBonusClaimed: false,
        profileComplete: false,
        tutorialCompleted: false,
        tutorialAreasSeen: {},
        createdAt: now,
        updatedAt: now,
      } as User);
    }
  } catch (err) {
    console.warn('bootstrapAuthenticatedUser:', err);
  }
}

function applyLocalSession(
  setCurrentUser: (u: SupabaseAuthUser | null) => void,
  setUserData: (u: User | null) => void,
  setIsLocalMode: (v: boolean) => void
) {
  enableLocalSession();
  ensureDevGame();
  setCurrentUser(mockSupabaseUser);
  setUserData(null);
  setIsLocalMode(true);
}

export const SupabaseAuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<SupabaseAuthUser | null>(null);
  const [userData, setUserData] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isLocalMode, setIsLocalMode] = useState(false);

  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    let cancelled = false;

    const finishLoading = () => {
      if (!cancelled) setLoading(false);
    };

    if (isLocalSession()) {
      applyLocalSession(setCurrentUser, setUserData, setIsLocalMode);
      finishLoading();
      if (!isSupabaseConfigured() || SKIP_AUTH) {
        return;
      }
    }

    if (!isSupabaseConfigured()) {
      if (!SKIP_AUTH && !isLocalSession()) {
        setAuthError(i18n.t('auth.context.firebaseConfig'));
      }
      finishLoading();
      return;
    }

    unsubscribe = onSupabaseAuthChange(async (user) => {
      if (cancelled) return;

      if (isLocalSession()) {
        finishLoading();
        return;
      }

      setCurrentUser(user);
      setIsLocalMode(false);

      if (user) {
        disableLocalSession();
        setAuthError(null);
        try {
          await bootstrapAuthenticatedUser(user.uid, user.email);
          if (!cancelled) {
            const profile = await loadUserProfile(user.uid);
            setUserData(profile);
          }
        } catch (error) {
          console.error('Error loading user profile:', error);
        }
      } else {
        setUserData(null);
      }

      finishLoading();
    });

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, []);

  const loginAsLocalDemo = () => {
    void (async () => {
      if (isSupabaseConfigured()) {
        try {
          await signOutSupabase();
        } catch {
          /* sin sesión activa */
        }
      }
    })();
    applyLocalSession(setCurrentUser, setUserData, setIsLocalMode);
    setAuthError(null);
    setLoading(false);
  };

  const loginWithEmailHandler = async (email: string, password: string) => {
    if (!isSupabaseConfigured()) {
      throw new Error(i18n.t('auth.context.firebaseNotConfigured'));
    }
    disableLocalSession();
    setAuthError(null);
    const user = await signInWithEmailPassword(email, password);
    setCurrentUser(user);
    setIsLocalMode(false);
    try {
      await bootstrapAuthenticatedUser(user.uid, user.email);
      const profile = await loadUserProfile(user.uid);
      setUserData(profile);
    } catch (error) {
      console.error('Error loading user profile:', error);
    }
    setLoading(false);
  };

  const registerWithEmailHandler = async (email: string, password: string) => {
    if (!isSupabaseConfigured()) {
      throw new Error(i18n.t('auth.context.firebaseNotConfigured'));
    }
    disableLocalSession();
    setAuthError(null);
    const user = await registerWithEmailPassword(email, password);
    setCurrentUser(user);
    setIsLocalMode(false);
    try {
      await bootstrapAuthenticatedUser(user.uid, user.email);
      const profile = await loadUserProfile(user.uid);
      setUserData(profile);
    } catch (error) {
      console.error('Error loading user profile:', error);
    }
    setLoading(false);
  };

  const logoutHandler = async () => {
    await signOutSupabase();
    setCurrentUser(null);
    setUserData(null);
    setIsLocalMode(false);
  };

  return (
    <SupabaseAuthContext.Provider
      value={{
        currentUser,
        userData,
        loading,
        isLocalMode,
        authError,
        clearAuthError: () => setAuthError(null),
        loginWithEmail: loginWithEmailHandler,
        registerWithEmail: registerWithEmailHandler,
        loginAsLocalDemo,
        logout: logoutHandler,
      }}
    >
      {children}
    </SupabaseAuthContext.Provider>
  );
};

export function useSupabaseAuth(): SupabaseAuthContextType {
  const ctx = useContext(SupabaseAuthContext);
  if (!ctx) {
    throw new Error('useSupabaseAuth must be used within SupabaseAuthProvider');
  }
  return ctx;
}
