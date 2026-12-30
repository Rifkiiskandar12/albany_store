import { Navigate, Route, Routes } from 'react-router-dom';
import { AcceptInvitationPage } from '../features/auth/AcceptInvitationPage';
import { LoginPage } from '../features/auth/LoginPage';
import { MfaSetupPage } from '../features/auth/MfaSetupPage';
import { RegisterOwnerPage } from '../features/auth/RegisterOwnerPage';
import { VerifyEmailPage } from '../features/auth/VerifyEmailPage';

export function AppRouter() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterOwnerPage />} />
      <Route path="/verify-email" element={<VerifyEmailPage />} />
      <Route path="/accept-invitation" element={<AcceptInvitationPage />} />
      <Route path="/mfa-setup" element={<MfaSetupPage />} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
