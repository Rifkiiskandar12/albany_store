import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../features/auth/hooks/useAuth';
import { useTenant } from '../../features/tenant/hooks/useTenant';
import { AuthLayout } from '../layout/AuthLayout';

interface TenantGuardProps {
  children: ReactNode;
}

export function TenantGuard({ children }: TenantGuardProps) {
  const { isAuthenticated, loading: authLoading, signOut } = useAuth();
  const { memberId, storeName, memberStatus, loading: tenantLoading, error, refreshTenant } =
    useTenant();

  if (authLoading || tenantLoading) {
    return (
      <div className="min-h-screen bg-albany-cream flex items-center justify-center px-4">
        <p className="text-sm font-medium text-albany-green">Memuat data toko...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (error) {
    return (
      <AuthLayout title="Gagal Memuat Toko" subtitle="Terjadi kendala saat memeriksa keanggotaan.">
        <div className="space-y-4 text-sm text-stone-700">
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-red-700"
          >
            {error}
          </div>
          <button
            type="button"
            onClick={() => void refreshTenant()}
            className="w-full rounded-xl bg-albany-green px-4 py-2.5 text-sm font-semibold text-white hover:opacity-95 cursor-pointer"
          >
            Coba Lagi
          </button>
          <button
            type="button"
            onClick={() => void signOut()}
            className="w-full rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-medium text-stone-700 hover:bg-stone-50 cursor-pointer"
          >
            Keluar
          </button>
        </div>
      </AuthLayout>
    );
  }

  if (!memberId) {
    return (
      <AuthLayout
        title="Belum Terhubung ke Toko"
        subtitle="Akun Anda belum memiliki keanggotaan pada bisnis mana pun."
      >
        <div className="space-y-4 text-sm text-stone-700">
          <p className="text-stone-600">
            Silakan daftar sebagai Owner untuk membuat bisnis privat atau buka tautan undangan
            resmi dari Owner toko Anda.
          </p>
          <button
            type="button"
            onClick={() => void signOut()}
            className="w-full rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-medium text-stone-700 hover:bg-stone-50 cursor-pointer"
          >
            Keluar
          </button>
        </div>
      </AuthLayout>
    );
  }

  if (memberStatus === 'inactive') {
    return (
      <AuthLayout
        title="Akses Dinonaktifkan"
        subtitle="Keanggotaan Anda pada toko ini sedang tidak aktif."
      >
        <div className="space-y-4 text-sm text-stone-700">
          <div
            role="alert"
            className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-amber-800"
          >
            Akun Anda terikat pada toko <strong>{storeName || 'asal'}</strong> dengan status
            nonaktif dan tidak dapat mengakses area bisnis maupun bergabung ke bisnis lain.
          </div>
          <button
            type="button"
            onClick={() => void signOut()}
            className="w-full rounded-xl bg-albany-green px-4 py-2.5 text-sm font-semibold text-white hover:opacity-95 cursor-pointer"
          >
            Keluar
          </button>
        </div>
      </AuthLayout>
    );
  }

  return <>{children}</>;
}
