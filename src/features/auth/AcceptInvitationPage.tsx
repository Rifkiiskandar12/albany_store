import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { acceptStoreInvitation } from '../team/services/teamService';
import { useTenant } from '../tenant/hooks/useTenant';
import { useAuth } from './hooks/useAuth';

export function AcceptInvitationPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const { refreshTenant } = useTenant();

  const [token, setToken] = useState(searchParams.get('token') ?? '');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-albany-cream flex items-center justify-center px-4">
        <p className="text-sm font-medium text-albany-green">Memeriksa sesi...</p>
      </div>
    );
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);

    if (!token.trim()) {
      setErrorMessage('Token undangan wajib diisi.');
      return;
    }

    setSubmitting(true);
    try {
      await acceptStoreInvitation(token);
      await refreshTenant();
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Undangan tidak valid, kedaluwarsa, atau akun sudah terhubung dengan bisnis lain.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Terima Undangan"
      subtitle="Gabung ke toko menggunakan tautan undangan privat dari Owner."
    >
      {!isAuthenticated ? (
        <div className="space-y-4 text-sm text-stone-700">
          <p className="text-stone-600">
            Silakan masuk terlebih dahulu menggunakan email yang diundang oleh Owner toko.
          </p>
          <Link
            to="/login"
            className="block w-full text-center rounded-xl bg-albany-green px-4 py-2.5 text-sm font-semibold text-white hover:opacity-95"
          >
            Masuk ke Akun
          </Link>
        </div>
      ) : !user?.email_confirmed_at ? (
        <div className="space-y-4 text-sm text-stone-700">
          <p className="text-stone-600">
            Email Anda wajib diverifikasi terlebih dahulu sebelum menerima undangan.
          </p>
          <Link
            to="/verify-email"
            className="block w-full text-center rounded-xl bg-albany-green px-4 py-2.5 text-sm font-semibold text-white hover:opacity-95"
          >
            Verifikasi Email
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4 text-sm">
          {errorMessage ? (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-red-700"
            >
              {errorMessage}
            </div>
          ) : null}

          <div>
            <label htmlFor="invite-token" className="block text-sm font-medium text-stone-700 mb-1">
              Token Undangan
            </label>
            <input
              id="invite-token"
              type="text"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Tempel token undangan"
              disabled={submitting}
              className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm focus:border-albany-green focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-albany-green px-4 py-2.5 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-60 cursor-pointer"
          >
            {submitting ? 'Memproses...' : 'Terima Undangan'}
          </button>

          <div className="pt-2">
            <Link to="/dashboard" className="text-albany-green font-medium underline">
              Kembali ke Dashboard
            </Link>
          </div>
        </form>
      )}
    </AuthLayout>
  );
}
