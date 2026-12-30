import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { signUpOwner } from './services/authService';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function RegisterOwnerPage() {
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [storeName, setStoreName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!fullName.trim()) {
      setErrorMessage('Nama lengkap wajib diisi.');
      return;
    }
    if (!storeName.trim()) {
      setErrorMessage('Nama bisnis wajib diisi.');
      return;
    }
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !EMAIL_REGEX.test(trimmedEmail)) {
      setErrorMessage('Format email tidak valid.');
      return;
    }
    if (password.length < 8) {
      setErrorMessage('Password minimal 8 karakter.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage('Konfirmasi password tidak cocok.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await signUpOwner({
        email: trimmedEmail,
        password,
        fullName,
        storeName,
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      });

      if (result.session && !result.user?.email_confirmed_at) {
        navigate('/verify-email', { replace: true });
        return;
      }

      setSuccessMessage(
        'Pendaftaran berhasil. Silakan periksa kotak masuk email Anda untuk memverifikasi akun sebelum membuat toko.'
      );
    } catch (error) {
      if (error instanceof Error && error.message.toLowerCase().includes('already registered')) {
        setErrorMessage('Email sudah terdaftar. Silakan masuk melalui halaman Login.');
      } else {
        setErrorMessage('Gagal mendaftarkan akun Owner. Silakan coba lagi beberapa saat.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Registrasi Owner"
      subtitle="Buat akun pribadi dan daftarkan bisnis privat Anda."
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
          <label htmlFor="full-name" className="block text-sm font-medium text-stone-700 mb-1">
            Nama Lengkap
          </label>
          <input
            id="full-name"
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Nama lengkap Anda"
            disabled={submitting}
            className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-900 focus:border-albany-green focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="store-name" className="block text-sm font-medium text-stone-700 mb-1">
            Nama Bisnis / Toko
          </label>
          <input
            id="store-name"
            type="text"
            value={storeName}
            onChange={(e) => setStoreName(e.target.value)}
            placeholder="Contoh: Toko Sembako Albany"
            disabled={submitting}
            className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-900 focus:border-albany-green focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="reg-email" className="block text-sm font-medium text-stone-700 mb-1">
            Email
          </label>
          <input
            id="reg-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nama@contoh.com"
            disabled={submitting}
            className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-900 focus:border-albany-green focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="reg-password" className="block text-sm font-medium text-stone-700 mb-1">
            Password
          </label>
          <input
            id="reg-password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimal 8 karakter"
            disabled={submitting}
            className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-900 focus:border-albany-green focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="reg-confirm-password"
            className="block text-sm font-medium text-stone-700 mb-1"
          >
            Konfirmasi Password
          </label>
          <input
            id="reg-confirm-password"
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Ulangi password"
            disabled={submitting}
            className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-900 focus:border-albany-green focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-xl bg-albany-green px-4 py-2.5 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-60 cursor-pointer"
        >
          {submitting ? 'Mendaftarkan...' : 'Daftar sebagai Owner'}
        </button>

        <div className="pt-2 text-sm">
          <Link to="/login" className="text-albany-green font-medium underline">
            Sudah punya akun? Masuk
          </Link>
        </div>
      </form>
    </AuthLayout>
  );
}
