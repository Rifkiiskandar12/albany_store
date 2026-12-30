import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { useTenant } from '../tenant/hooks/useTenant';
import { useAuth } from './hooks/useAuth';
import { createStoreWithOwner } from './services/authService';

interface CallbackUrlState {
  errorCode: string | null;
  errorDescription: string | null;
  hasVerificationParams: boolean;
}

function parseCallbackUrl(search: string, hash: string): CallbackUrlState {
  const searchParams = new URLSearchParams(search);
  const hashString = hash.startsWith('#') ? hash.slice(1) : hash;
  const hashParams = new URLSearchParams(hashString);

  const error = searchParams.get('error') ?? hashParams.get('error');
  const errorCode = searchParams.get('error_code') ?? hashParams.get('error_code') ?? error;
  const errorDescription =
    searchParams.get('error_description') ?? hashParams.get('error_description');

  const hasVerificationParams = Boolean(
    searchParams.get('code') ||
      searchParams.get('token_hash') ||
      searchParams.get('type') ||
      hashParams.get('access_token') ||
      hashParams.get('type')
  );

  return {
    errorCode,
    errorDescription,
    hasVerificationParams,
  };
}

function getCallbackErrorMessage(errorCode: string | null, errorDescription: string | null): string {
  const combined = `${errorCode ?? ''} ${errorDescription ?? ''}`.toLowerCase();
  if (combined.includes('expired') || combined.includes('otp_expired')) {
    return 'Tautan verifikasi sudah kedaluwarsa atau sudah pernah digunakan. Silakan masuk dan minta tautan verifikasi baru.';
  }
  return 'Verifikasi email gagal atau tautan tidak valid. Silakan coba masuk kembali.';
}

export function AuthCallbackPage() {
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const { memberId, loading: tenantLoading, refreshTenant } = useTenant();
  const location = useLocation();
  const [creatingStore, setCreatingStore] = useState(false);
  const [storeError, setStoreError] = useState<string | null>(null);
  const attemptedRef = useRef(false);

  const urlState = useMemo(
    () => parseCallbackUrl(location.search, location.hash),
    [location.search, location.hash]
  );

  const pendingStoreName =
    typeof user?.user_metadata?.pending_store_name === 'string'
      ? user.user_metadata.pending_store_name.trim()
      : '';

  const handleProvisionStore = useCallback(async () => {
    if (!pendingStoreName) return;
    setCreatingStore(true);
    setStoreError(null);
    try {
      await createStoreWithOwner(pendingStoreName);
      await refreshTenant();
    } catch {
      setStoreError('Gagal membuat toko untuk akun Anda. Silakan coba lagi.');
    } finally {
      setCreatingStore(false);
    }
  }, [pendingStoreName, refreshTenant]);

  useEffect(() => {
    if (
      authLoading ||
      tenantLoading ||
      !isAuthenticated ||
      !user?.email_confirmed_at ||
      memberId ||
      !pendingStoreName ||
      attemptedRef.current
    ) {
      return;
    }

    attemptedRef.current = true;
    void handleProvisionStore();
  }, [
    authLoading,
    tenantLoading,
    isAuthenticated,
    user?.email_confirmed_at,
    memberId,
    pendingStoreName,
    handleProvisionStore,
  ]);

  if (authLoading || (isAuthenticated && user?.email_confirmed_at && (tenantLoading || creatingStore))) {
    return (
      <div className="min-h-screen bg-albany-cream flex items-center justify-center px-4">
        <p className="text-sm font-medium text-albany-green">
          {creatingStore ? 'Menyiapkan toko Anda...' : 'Memproses verifikasi email...'}
        </p>
      </div>
    );
  }

  if (urlState.errorCode || urlState.errorDescription) {
    const message = getCallbackErrorMessage(urlState.errorCode, urlState.errorDescription);
    return (
      <AuthLayout title="Verifikasi Gagal" subtitle="Tautan verifikasi tidak dapat diproses.">
        <div className="space-y-4 text-sm text-stone-700">
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-red-700"
          >
            {message}
          </div>
          <Link
            to="/login"
            className="block w-full text-center rounded-xl bg-albany-green px-4 py-2.5 text-sm font-semibold text-white hover:opacity-95"
          >
            Kembali ke Login
          </Link>
        </div>
      </AuthLayout>
    );
  }

  if (storeError) {
    return (
      <AuthLayout title="Gagal Membuat Toko" subtitle="Terjadi kendala saat menyiapkan bisnis Anda.">
        <div className="space-y-4 text-sm text-stone-700">
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-red-700"
          >
            {storeError}
          </div>
          <button
            type="button"
            onClick={() => void handleProvisionStore()}
            className="w-full rounded-xl bg-albany-green px-4 py-2.5 text-sm font-semibold text-white hover:opacity-95 cursor-pointer"
          >
            Coba Lagi
          </button>
        </div>
      </AuthLayout>
    );
  }

  if (isAuthenticated && user?.email_confirmed_at) {
    return <Navigate to="/dashboard" replace />;
  }

  if (isAuthenticated && !user?.email_confirmed_at) {
    return <Navigate to="/verify-email" replace />;
  }

  if (urlState.hasVerificationParams) {
    return (
      <AuthLayout
        title="Tautan Verifikasi Dibuka"
        subtitle="Silakan masuk menggunakan akun Anda untuk melanjutkan."
      >
        <div className="space-y-4 text-sm text-stone-700">
          <div
            role="status"
            className="rounded-xl border border-stone-200 bg-albany-cream px-3 py-2.5 text-stone-700"
          >
            Tautan verifikasi telah dibuka. Silakan coba masuk menggunakan akun Anda. Jika email
            belum terverifikasi, periksa kembali tautan verifikasi atau minta pengiriman ulang.
          </div>
          <Link
            to="/login"
            className="block w-full text-center rounded-xl bg-albany-green px-4 py-2.5 text-sm font-semibold text-white hover:opacity-95"
          >
            Masuk ke Akun
          </Link>
        </div>
      </AuthLayout>
    );
  }

  return <Navigate to="/login" replace />;
}
