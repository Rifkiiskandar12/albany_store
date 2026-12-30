import { Link } from 'react-router-dom';
import { AuthLayout } from '../../components/layout/AuthLayout';

export function AcceptInvitationPage() {
  return (
    <AuthLayout
      title="Terima Undangan"
      subtitle="Gabung ke toko menggunakan tautan undangan privat dari Owner."
    >
      <div className="space-y-4 text-sm text-stone-600">
        <p>Halaman placeholder Terima Undangan (SCR-04).</p>
        <Link to="/login" className="inline-block text-albany-green font-medium underline">
          Kembali ke Login
        </Link>
      </div>
    </AuthLayout>
  );
}
