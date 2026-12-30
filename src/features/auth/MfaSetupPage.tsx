import { Link } from 'react-router-dom';
import { AuthLayout } from '../../components/layout/AuthLayout';

export function MfaSetupPage() {
  return (
    <AuthLayout
      title="MFA TOTP Owner"
      subtitle="Owner wajib menyelesaikan TOTP MFA sebelum mengakses area Owner."
    >
      <div className="space-y-4 text-sm text-stone-600">
        <p>Halaman placeholder Setup / Challenge MFA (SCR-05).</p>
        <Link to="/login" className="inline-block text-albany-green font-medium underline">
          Kembali ke Login
        </Link>
      </div>
    </AuthLayout>
  );
}
