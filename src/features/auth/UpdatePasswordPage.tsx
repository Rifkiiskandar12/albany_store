import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { useAuth } from './hooks/useAuth';
import { onAuthStateChange, updatePassword } from './services/authService';

export function UpdatePasswordPage() {
  const { isAuthenticated, loading } = useAuth();
  const [recoveryReady, setRecoveryReady] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    const {
      data: { subscription },
    } = onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setRecoveryReady(true);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const canUpdatePassword = recoveryReady || isAuthenticated;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (newPassword.length < 8) {
      setErrorMessage('Password baru minimal 8 karakter.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMessage('Konfirmasi password tidak cocok.');
      return;
    }

    setSubmitting(true);
    try {
      await updatePassword(newPassword);
      setSuccessMessage('Password berhasil diperbarui. Silakan gunakan password baru Anda.');
      setNewPassword('');
      setConfirmPassword('');
    } catch {
      setErrorMessage('Gagal memperbarui password. Pastikan tautan reset masih berlaku.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading && !recoveryReady) {
    return (
      <div className="min-h-screen bg-albany-cream flex items-center justify-center px-4">
        <p className="text-sm font-medium text-albany-green">Memverifikasi tautan pemulihan...</p>
      </div>
    );
  }

  return (
    <AuthLayout
      title="Atur Password Baru"
      subtitle="Masukkan password baru untuk akun Albany Store Anda."
    >
      {!canUpdatePassword ? (
        <div className="space-y-4 text-sm text-stone-600">
          <div
            role="alert"
            className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-amber-800"
          >
            Sesi pemulihan password tidak ditemukan atau sudah kedaluwarsa. Silakan minta tautan
            reset password baru.
          </div>
          <Link to="/forgot-password" className="inline-block text-albany-green font-medium underline">
            Minta Tautan Reset Password
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {errorMessage ? (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700"
            >
              {errorMessage}
            </div>
          ) : null}

          {successMessage ? (
            <div
              role="status"
              className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-800"
            >
              {successMessage}
            </div>
          ) : null}

          <div>
            <label htmlFor="new-password" className="block text-sm font-medium text-stone-700 mb-1">
              Password Baru
            </label>
            <input
              id="new-password"
              type="password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimal 8 karakter"
              disabled={submitting}
              className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-900 focus:border-albany-green focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="confirm-password"
              className="block text-sm font-medium text-stone-700 mb-1"
            >
              Konfirmasi Password Baru
            </label>
            <input
              id="confirm-password"
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Ulangi password baru"
              disabled={submitting}
              className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-900 focus:border-albany-green focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-albany-green px-4 py-2.5 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-60 cursor-pointer"
          >
            {submitting ? 'Menyimpan...' : 'Simpan Password Baru'}
          </button>

          <div className="pt-2 text-sm">
            <Link to="/login" className="text-albany-green font-medium underline">
              Kembali ke Login
            </Link>
          </div>
        </form>
      )}
    </AuthLayout>
  );
}
