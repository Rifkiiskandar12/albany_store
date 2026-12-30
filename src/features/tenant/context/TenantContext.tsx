import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { TenantInfo } from '../../../types/tenant';
import { useAuth } from '../../auth/hooks/useAuth';
import { fetchUserTenant } from '../services/tenantService';
import { TenantContext } from './tenantContextObject';
import type { TenantContextValue } from './tenantContextObject';

interface TenantState {
  userId: string;
  data: TenantInfo | null;
  error: string | null;
}

interface TenantProviderProps {
  children: ReactNode;
}

export function TenantProvider({ children }: TenantProviderProps) {
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const [tenantState, setTenantState] = useState<TenantState | null>(null);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const requestIdRef = useRef(0);

  useEffect(() => {
    if (authLoading || !isAuthenticated || !user?.id) {
      requestIdRef.current += 1;
      return;
    }

    const userId = user.id;
    const currentRequestId = ++requestIdRef.current;

    fetchUserTenant(userId)
      .then((result) => {
        if (requestIdRef.current !== currentRequestId) return;
        setTenantState({ userId, data: result, error: null });
      })
      .catch(() => {
        if (requestIdRef.current !== currentRequestId) return;
        setTenantState({
          userId,
          data: null,
          error: 'Gagal memuat data keanggotaan toko. Silakan coba lagi.',
        });
      });
  }, [authLoading, isAuthenticated, user?.id]);

  const refreshTenant = useCallback(async () => {
    if (!isAuthenticated || !user?.id) {
      return;
    }

    const userId = user.id;
    const currentRequestId = ++requestIdRef.current;
    setIsRefreshing(true);

    try {
      const result = await fetchUserTenant(userId);
      if (requestIdRef.current !== currentRequestId) return;
      setTenantState({ userId, data: result, error: null });
    } catch {
      if (requestIdRef.current !== currentRequestId) return;
      setTenantState({
        userId,
        data: null,
        error: 'Gagal memuat data keanggotaan toko. Silakan coba lagi.',
      });
    } finally {
      if (requestIdRef.current === currentRequestId) {
        setIsRefreshing(false);
      }
    }
  }, [isAuthenticated, user]);

  const isSettled = Boolean(isAuthenticated && user?.id && tenantState?.userId === user.id);
  const activeTenant = isSettled ? (tenantState?.data ?? null) : null;
  const activeError = isSettled ? (tenantState?.error ?? null) : null;
  const isLoading = authLoading || (Boolean(isAuthenticated && user?.id) && (!isSettled || isRefreshing));

  const value = useMemo<TenantContextValue>(
    () => ({
      memberId: activeTenant?.memberId ?? null,
      storeId: activeTenant?.storeId ?? null,
      storeName: activeTenant?.storeName ?? null,
      role: activeTenant?.role ?? null,
      memberStatus: activeTenant?.memberStatus ?? null,
      loading: isLoading,
      error: activeError,
      refreshTenant,
    }),
    [activeTenant, activeError, isLoading, refreshTenant]
  );

  return <TenantContext.Provider value={value}>{children}</TenantContext.Provider>;
}
