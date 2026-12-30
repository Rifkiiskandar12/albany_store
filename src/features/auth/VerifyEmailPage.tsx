import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { useAuth } from './hooks/useAuth';
import { resendVerificationEmail } from './services/authService';

export function VerifyEmailPage() {
  const { user, isAuthenticated, loading, signOut } = useAuth();
  const [resending, setResending] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (loading) {
    return (
      <div className="min-h-screen bg-albany-cream flex items-center justify-center px-4">
        <p className="text-sm font-medium text-albany-green">Memeriksa status verifikasi...</p>
      </div>
    );
  }

  const isEmailVerified = Boolean(user?.email_confirmed_at);

  const handleResend = async () => {
    if (!user?.email) {
      setErrorMessage('Email pengguna tidak ditemukan. Silakan masuk kembali.');
      return;
    }

    setErrorMessage(null);
    setSuccessMessage(null);
    setResending(true);

    try {
      await resendVerificationEmail(user.email);
      setSuccessMessage('Email verifikasi telah dikirim ulang. Silakan periksa kotak masuk Anda.');
    } catch {
      setErrorMessage('Gagal mengirim ulang email verifikasi. Silakan coba beberapa saat lagi.');
    } finally {
      setResending(false);
    }
  };

  const handleBackToLogin = async () => {
    if (isAuthenticated) {
      await signOut().catch(() => undefined);
    }
  };

  return (
    <AuthLayout
      title="Verifikasi Email"
      subtitle="Email wajib terverifikasi sebelum mengakses data bisnis Albany Store."
    >
      <div className="space-y-4 text-sm text-stone-700">
        {errorMessage ? (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-red-700"
          >
            {errorMessage}
          </div>
        ) : null}

        {successMessage ? (
          <div
            role="status"
            className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-emerald-800"
          >
            {successMessage}
          </div>
        ) : null}

        {user?.email ? (
          <div className="rounded-xl bg-albany-cream p-3 border border-stone-200">
            <p className="text-xs text-stone-500">Email Akun</p>
            <p className="font-medium text-albany-green break-all">{user.email}</p>
          </div>
        ) : null}

        {isEmailVerified ? (
          <div className="space-y-3">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-emerald-800">
              Email Anda sudah terverifikasi.
            </div>
            <Link
              to="/session-ready"
              className="block w-full text-center rounded-xl bg-albany-green px-4 py-2.5 text-sm font-semibold text-white hover:opacity-95"
            >
              Lanjutkan
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-stone-600">
              Silakan buka tautan verifikasi yang dikirim ke email Anda. Jika belum menerima email,
              Anda dapat mengirim ulang di bawah ini.
            </p>
            {user?.email ? (
              <button
                type="button"
                onClick={handleResend}
                disabled={resending}
                className="w-full rounded-xl bg-albany-green px-4 py-2.5 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-60 cursor-pointer"
              >
                {resending ? 'Mengirim...' : 'Kirim Ulang Email Verifikasi'}
              </button>
            ) : null}
          </div>
        )}

        <div className="pt-2">
          <Link
            to="/login"
            onClick={handleBackToLogin}
            className="inline-block text-albany-green font-medium underline"
          >
            Kembali ke Login
          </Link>
        </div>
      </div>
    </AuthLayout>
  );
}
