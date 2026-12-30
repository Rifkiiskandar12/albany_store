import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { useAuth } from './hooks/useAuth';

export function SessionReadyPage() {
  const { user, isAuthenticated, loading, signOut } = useAuth();
  const [signingOut, setSigningOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);

  if (loading) {
    return (
      <div className="min-h-screen bg-albany-cream flex items-center justify-center px-4">
        <p className="text-sm font-medium text-albany-green">Memeriksa sesi...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  const handleSignOut = async () => {
    setLogoutError(null);
    setSigningOut(true);
    try {
      await signOut();
    } catch {
      setLogoutError('Gagal keluar dari sesi. Silakan coba lagi.');
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <AuthLayout
      title="Sesi Aktif"
      subtitle="Anda sudah masuk ke Supabase Auth. Verifikasi role dan akses toko akan dilakukan pada tahap berikutnya."
    >
      <div className="space-y-4 text-sm text-stone-700">
        {logoutError ? (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700"
          >
            {logoutError}
          </div>
        ) : null}

        <div className="rounded-xl bg-albany-cream p-3 border border-stone-200">
          <p className="text-xs text-stone-500">Email Terautentikasi</p>
          <p className="font-medium text-albany-green break-all">{user?.email ?? '-'}</p>
        </div>

        <button
          type="button"
          onClick={handleSignOut}
          disabled={signingOut}
          className="w-full rounded-xl bg-albany-green px-4 py-2.5 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-60 cursor-pointer"
        >
          {signingOut ? 'Keluar...' : 'Keluar (Logout)'}
        </button>
      </div>
    </AuthLayout>
  );
}
