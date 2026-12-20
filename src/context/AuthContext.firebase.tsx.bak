import React, { createContext, useContext, useEffect, useState } from 'react';
import type { User as FirebaseUser } from 'firebase/auth';
import type { User } from '../types';
import {
  SKIP_AUTH,
  DEV_PLAYER_EMAIL,
  DEV_PLAYER_UID,
  isLocalSession,
  enableLocalSession,
  disableLocalSession,
} from '../config/devMode';
import { ensureDevGame, resetDevGame } from '../dev/devGameStore';
import { prepareServerSelectionAfterLogin, clearServerSessionConfirmation, confirmServerForSession, getStoredGameServer, isServerConfirmedForSession } from '../utils/gameServerStorage';
import {
  registerWithEmailPassword,
  signInWithEmailPassword,
} from '../auth/emailAuth';
import { stashRegistrationPassword } from '../utils/registrationPasswordBridge';
import { isFirebaseConfigured } from '../config/firebase';
import { waitForAuthToken } from '../utils/firebaseAuthReady';
import i18n from '../i18n';
import { getAccountBlockedMessage } from '../utils/accountBlockMessage';
import { getFirestoreErrorMessage } from '../utils/firestoreErrors';

interface AuthContextType {
  currentUser: FirebaseUser | null;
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

const AuthContext = createContext<AuthContextType | null>(null);

const mockFirebaseUser = {
  uid: DEV_PLAYER_UID,
  email: DEV_PLAYER_EMAIL,
  displayName: i18n.t('auth.context.localPlayerName'),
} as FirebaseUser;

async function loadUserProfile(uid: string): Promise<User | null> {
  await waitForAuthToken(true, uid);
  const { db } = await import('../config/firebase');
  const { doc, getDoc } = await import('firebase/firestore');
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    return snap.exists() ? (snap.data() as User) : null;
  } catch (error) {
    throw new Error(getFirestoreErrorMessage(error, i18n.t('auth.context.loadProfileFailed')));
  }
}

async function signOutBlockedUser(): Promise<void> {
  const { auth } = await import('../config/firebase');
  const { signOut } = await import('firebase/auth');
  await signOut(auth);
}

async function applyProfileOrBlock(
  uid: string,
  setUserData: (u: User | null) => void,
  setAuthError: (e: string | null) => void
): Promise<boolean> {
  const profile = await loadUserProfile(uid);
  if (profile?.blocked) {
    await signOutBlockedUser();
    setUserData(null);
    setAuthError(getAccountBlockedMessage(profile.blockedReason));
    return true;
  }
  setUserData(profile);
  return false;
}

async function bootstrapAuthenticatedUser(uid: string, email: string | null): Promise<void> {
  await waitForAuthToken(true, uid);
  const { ensureUserDocuments } = await import('../services/userInitService');
  const init = await ensureUserDocuments(uid, email);
  if (!init.ok && init.error) {
    console.warn('ensureUserDocuments:', init.error);
  }

  const { getStoredReferralNickname } = await import('../utils/referralStorage');
  const pendingReferral = getStoredReferralNickname();
  if (pendingReferral) {
    const { cloudFunctionsService } = await import('../services/cloudFunctionsService');
    const linkResult = await cloudFunctionsService.linkReferralNickname(pendingReferral);
    if (!linkResult.success) {
      console.warn('linkReferralNickname:', linkResult.error ?? linkResult.message);
    }
  }
}

function applyLocalSession(
  setCurrentUser: (u: FirebaseUser | null) => void,
  setUserData: (u: User | null) => void,
  setIsLocalMode: (v: boolean) => void
) {
  enableLocalSession();
  ensureDevGame();
  setCurrentUser(mockFirebaseUser);
  setUserData(null);
  setIsLocalMode(true);
}

async function syncFirebaseUserToState(
  setCurrentUser: (u: FirebaseUser | null) => void,
  setUserData: (u: User | null) => void,
  setIsLocalMode: (v: boolean) => void,
  setAuthError: (e: string | null) => void
) {
  const { auth } = await import('../config/firebase');
  const user = auth.currentUser;
  if (!user) return;

  disableLocalSession();
  setCurrentUser(user);
  setIsLocalMode(false);
  setAuthError(null);

  try {
    await bootstrapAuthenticatedUser(user.uid, user.email);
    await applyProfileOrBlock(user.uid, setUserData, setAuthError);
  } catch (error) {
    console.error('syncFirebaseUserToState:', error);
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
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
      if (!isFirebaseConfigured() || SKIP_AUTH) {
        return;
      }
    }

    if (!isFirebaseConfigured()) {
      if (!SKIP_AUTH && !isLocalSession()) {
        setAuthError(i18n.t('auth.context.firebaseConfig'));
      }
      finishLoading();
      return;
    }

    const init = async () => {
      const { initAppCheckIfConfigured } = await import('../config/appCheck');
      await initAppCheckIfConfigured();
      const { auth } = await import('../config/firebase');
      const { onAuthStateChanged } = await import('firebase/auth');

      let initialAuthEvent = true;

      unsubscribe = onAuthStateChanged(auth, async (user) => {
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
              await applyProfileOrBlock(user.uid, setUserData, setAuthError);
            }
            if (
              initialAuthEvent &&
              !isServerConfirmedForSession(user.uid) &&
              getStoredGameServer(user.uid)
            ) {
              confirmServerForSession(user.uid);
            }
          } catch (error) {
            console.error('Error loading user profile:', error);
          }
        } else {
          setUserData(null);
        }

        initialAuthEvent = false;
        finishLoading();
      });
    };

    init().catch((error) => {
      console.error('Auth init failed:', error);
      if (!cancelled) {
        setAuthError(i18n.t('auth.context.authConnectFailed'));
        finishLoading();
      }
    });

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, []);

  const loginAsLocalDemo = () => {
    void (async () => {
      if (isFirebaseConfigured()) {
        try {
          const { auth } = await import('../config/firebase');
          const { signOut } = await import('firebase/auth');
          if (auth.currentUser) await signOut(auth);
        } catch {
          /* sin sesión Firebase activa */
        }
      }
    })();
    prepareServerSelectionAfterLogin(DEV_PLAYER_UID);
    applyLocalSession(setCurrentUser, setUserData, setIsLocalMode);
    setAuthError(null);
    setLoading(false);
  };

  const loginWithEmailHandler = async (email: string, password: string) => {
    if (!isFirebaseConfigured()) {
      throw new Error(i18n.t('auth.context.firebaseNotConfigured'));
    }
    disableLocalSession();
    setAuthError(null);
    await signInWithEmailPassword(email, password);
    const { auth } = await import('../config/firebase');
    if (auth.currentUser) {
      prepareServerSelectionAfterLogin(auth.currentUser.uid);
    }
    await syncFirebaseUserToState(
      setCurrentUser,
      setUserData,
      setIsLocalMode,
      setAuthError
    );
    setLoading(false);
  };

  const registerWithEmailHandler = async (email: string, password: string) => {
    if (!isFirebaseConfigured()) {
      throw new Error(i18n.t('auth.context.firebaseNotConfigured'));
    }
    disableLocalSession();
    setAuthError(null);
    await registerWithEmailPassword(email, password);
    stashRegistrationPassword(password);
    const { auth } = await import('../config/firebase');
    if (auth.currentUser) {
      prepareServerSelectionAfterLogin(auth.currentUser.uid);
    }
    await syncFirebaseUserToState(
      setCurrentUser,
      setUserData,
      setIsLocalMode,
      setAuthError
    );
    setLoading(false);
  };

  const logout = async () => {
    const { resetCloudFunctionsApi } = await import('../services/cloudFunctionsService');
    resetCloudFunctionsApi();
    const uidBeforeLogout = currentUser?.uid;

    if (isLocalMode || isLocalSession()) {
      disableLocalSession();
      resetDevGame();
      clearServerSessionConfirmation(uidBeforeLogout ?? DEV_PLAYER_UID);
      setCurrentUser(null);
      setUserData(null);
      setIsLocalMode(false);
      return;
    }
    const { auth } = await import('../config/firebase');
    const { signOut } = await import('firebase/auth');
    if (uidBeforeLogout) {
      clearServerSessionConfirmation(uidBeforeLogout);
    }
    await signOut(auth);
    setCurrentUser(null);
    setUserData(null);
    setIsLocalMode(false);
  };

  return (
    <AuthContext.Provider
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
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};
