import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useTenant } from '../../features/tenant/hooks/useTenant';
import type { AppRole } from '../../types/domain';
import { AuthLayout } from '../layout/AuthLayout';

interface RoleGuardProps {
  allowedRoles: AppRole[];
  children: ReactNode;
}

export function RoleGuard({ allowedRoles, children }: RoleGuardProps) {
  const { memberId, role, memberStatus, loading, error, refreshTenant } = useTenant();

  if (loading) {
    return (
      <div className="min-h-screen bg-albany-cream flex items-center justify-center px-4">
        <p className="text-sm font-medium text-albany-green">Memeriksa hak akses...</p>
      </div>
    );
  }

  if (error) {
    return (
      <AuthLayout title="Gagal Memeriksa Akses" subtitle="Terjadi kendala saat memuat role akun.">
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
        </div>
      </AuthLayout>
    );
  }

  if (!memberId || memberStatus !== 'active' || !role || !allowedRoles.includes(role)) {
    return (
      <AuthLayout
        title="Akses Ditolak"
        subtitle="Anda tidak memiliki izin untuk membuka halaman ini."
      >
        <div className="space-y-4 text-sm text-stone-700">
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-red-700"
          >
            Role atau status keanggotaan Anda tidak diizinkan mengakses fitur ini.
          </div>
          <Link
            to="/session-ready"
            className="block w-full text-center rounded-xl bg-albany-green px-4 py-2.5 text-sm font-semibold text-white hover:opacity-95"
          >
            Kembali
          </Link>
        </div>
      </AuthLayout>
    );
  }

  return <>{children}</>;
}
