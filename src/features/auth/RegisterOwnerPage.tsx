import { Link } from 'react-router-dom';
import { AuthLayout } from '../../components/layout/AuthLayout';

export function RegisterOwnerPage() {
  return (
    <AuthLayout
      title="Registrasi Owner"
      subtitle="Buat akun dan daftarkan bisnis privat Anda."
    >
      <div className="space-y-4 text-sm text-stone-600">
        <p>Halaman placeholder Registrasi Owner (SCR-02).</p>
        <Link to="/login" className="inline-block text-albany-green font-medium underline">
          Kembali ke Login
        </Link>
      </div>
    </AuthLayout>
  );
}
