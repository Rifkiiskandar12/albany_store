import { useMemo } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { useAuth } from './hooks/useAuth';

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
  const { user, isAuthenticated, loading } = useAuth();
  const location = useLocation();

  const urlState = useMemo(
    () => parseCallbackUrl(location.search, location.hash),
    [location.search, location.hash]
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-albany-cream flex items-center justify-center px-4">
        <p className="text-sm font-medium text-albany-green">Memproses verifikasi email...</p>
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

  if (isAuthenticated && user?.email_confirmed_at) {
    return <Navigate to="/session-ready" replace />;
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
