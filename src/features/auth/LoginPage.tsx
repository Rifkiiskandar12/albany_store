import { Link } from 'react-router-dom';
import { AuthLayout } from '../../components/layout/AuthLayout';

export function LoginPage() {
  return (
    <AuthLayout
      title="Masuk"
      subtitle="Gunakan akun pribadi Anda untuk mengakses operasional toko."
    >
      <div className="space-y-4 text-sm text-stone-600">
        <p>Halaman placeholder Login (SCR-01).</p>
        <div className="flex flex-col gap-2 pt-2">
          <Link to="/register" className="text-albany-green font-medium underline">
            Daftar sebagai Owner baru
          </Link>
          <Link to="/verify-email" className="text-albany-green font-medium underline">
            Verifikasi Email
          </Link>
          <Link to="/accept-invitation" className="text-albany-green font-medium underline">
            Terima Undangan Anggota
          </Link>
          <Link to="/mfa-setup" className="text-albany-green font-medium underline">
            Setup / Challenge MFA
          </Link>
        </div>
      </div>
    </AuthLayout>
  );
}
