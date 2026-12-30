import { Link } from 'react-router-dom';
import { AuthLayout } from '../../components/layout/AuthLayout';

export function VerifyEmailPage() {
  return (
    <AuthLayout
      title="Verifikasi Email"
      subtitle="Email wajib terverifikasi sebelum mengakses data bisnis."
    >
      <div className="space-y-4 text-sm text-stone-600">
        <p>Halaman placeholder Verifikasi Email (SCR-03).</p>
        <Link to="/login" className="inline-block text-albany-green font-medium underline">
          Kembali ke Login
        </Link>
      </div>
    </AuthLayout>
  );
}
