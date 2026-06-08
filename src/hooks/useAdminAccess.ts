import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { DEV_ADMIN_ENABLED, isClientAdminCandidate } from '../config/admin';
import { isLocalSession } from '../config/devMode';
import { cloudFunctionsService } from '../services/cloudFunctionsService';

export function useAdminAccess() {
  const { currentUser, loading: authLoading } = useAuth();
  const [isAdmin, setIsAdmin] = useState(false);
  const [checking, setChecking] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;

    if (!currentUser) {
      setIsAdmin(false);
      setChecking(false);
      return;
    }

    const candidate = isClientAdminCandidate(currentUser.uid, currentUser.email);
    const localDevAdmin = isLocalSession() && DEV_ADMIN_ENABLED;
    if (!candidate && !localDevAdmin) {
      setIsAdmin(false);
      setChecking(false);
      return;
    }

    let cancelled = false;
    setChecking(true);
    setError(null);

    cloudFunctionsService
      .checkAdminAccess()
      .then((res) => {
        if (cancelled) return;
        setIsAdmin(res.success && res.data?.isAdmin === true);
        if (!res.success) setError(res.error ?? res.message);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setIsAdmin(false);
        setError(err instanceof Error ? err.message : 'Admin check failed');
      })
      .finally(() => {
        if (!cancelled) setChecking(false);
      });

    return () => {
      cancelled = true;
    };
  }, [authLoading, currentUser?.uid, currentUser?.email]);

  return { isAdmin, checking: authLoading || checking, error };
}
