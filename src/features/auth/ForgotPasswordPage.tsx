import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { resetPasswordForEmail } from './services/authService';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMessage('Email wajib diisi.');
      return;
    }
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setErrorMessage('Format email tidak valid.');
      return;
    }

    setSubmitting(true);
    try {
      const redirectTo = `${window.location.origin}/update-password`;
      await resetPasswordForEmail(trimmedEmail, redirectTo);
      setSuccessMessage(
        'Jika email terdaftar, tautan reset password telah dikirim. Silakan periksa kotak masuk atau folder spam Anda.'
      );
    } catch {
      setErrorMessage('Gagal mengirim email reset password. Silakan coba lagi beberapa saat.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Lupa Password"
      subtitle="Masukkan email akun Anda untuk menerima tautan reset password."
    >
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
          <label htmlFor="reset-email" className="block text-sm font-medium text-stone-700 mb-1">
            Email
          </label>
          <input
            id="reset-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nama@contoh.com"
            disabled={submitting}
            className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-900 focus:border-albany-green focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-xl bg-albany-green px-4 py-2.5 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-60 cursor-pointer"
        >
          {submitting ? 'Mengirim...' : 'Kirim Tautan Reset Password'}
        </button>

        <div className="pt-2 text-sm">
          <Link to="/login" className="text-albany-green font-medium underline">
            Kembali ke Login
          </Link>
        </div>
      </form>
    </AuthLayout>
  );
}
