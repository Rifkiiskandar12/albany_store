import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { useAuth } from './hooks/useAuth';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function mapAuthErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    const msg = error.message.toLowerCase();
    if (msg.includes('invalid login credentials')) {
      return 'Email atau password salah. Silakan periksa kembali.';
    }
    if (msg.includes('email not confirmed')) {
      return 'Email Anda belum diverifikasi. Silakan periksa kotak masuk email Anda.';
    }
    if (msg.includes('too many requests')) {
      return 'Terlalu banyak percobaan login. Silakan tunggu beberapa saat.';
    }
    if (msg.includes('network') || msg.includes('fetch')) {
      return 'Koneksi ke server gagal. Periksa jaringan internet Anda.';
    }
  }
  return 'Gagal masuk. Silakan coba lagi beberapa saat.';
}

export function LoginPage() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMessage('Email wajib diisi.');
      return;
    }
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setErrorMessage('Format email tidak valid.');
      return;
    }
    if (!password) {
      setErrorMessage('Password wajib diisi.');
      return;
    }

    setSubmitting(true);
    try {
      await signIn(trimmedEmail, password);
    } catch (error) {
      setErrorMessage(mapAuthErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Masuk"
      subtitle="Gunakan akun pribadi Anda untuk mengakses operasional toko."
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

        <div>
          <label htmlFor="email" className="block text-sm font-medium text-stone-700 mb-1">
            Email
          </label>
          <input
            id="email"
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
          <label htmlFor="password" className="block text-sm font-medium text-stone-700 mb-1">
            Password
          </label>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan password"
              disabled={submitting}
              className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 pr-20 text-sm text-stone-900 focus:border-albany-green focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              disabled={submitting}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-medium text-albany-green hover:underline cursor-pointer"
            >
              {showPassword ? 'Sembunyikan' : 'Tampilkan'}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-xl bg-albany-green px-4 py-2.5 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-60 cursor-pointer"
        >
          {submitting ? 'Memproses...' : 'Masuk'}
        </button>

        <div className="pt-2 flex flex-col gap-2 text-sm">
          <Link to="/forgot-password" className="text-albany-green font-medium underline">
            Lupa Password?
          </Link>
          <Link to="/register" className="text-albany-green font-medium underline">
            Daftar sebagai Owner baru
          </Link>
          <Link to="/accept-invitation" className="text-albany-green font-medium underline">
            Terima Undangan Anggota
          </Link>
        </div>
      </form>
    </AuthLayout>
  );
}
