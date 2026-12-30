import { Navigate, Route, Routes } from 'react-router-dom';
import { GuestGuard } from '../components/guards/GuestGuard';
import { AcceptInvitationPage } from '../features/auth/AcceptInvitationPage';
import { ForgotPasswordPage } from '../features/auth/ForgotPasswordPage';
import { LoginPage } from '../features/auth/LoginPage';
import { MfaSetupPage } from '../features/auth/MfaSetupPage';
import { RegisterOwnerPage } from '../features/auth/RegisterOwnerPage';
import { SessionReadyPage } from '../features/auth/SessionReadyPage';
import { UpdatePasswordPage } from '../features/auth/UpdatePasswordPage';
import { VerifyEmailPage } from '../features/auth/VerifyEmailPage';

export function AppRouter() {
  return (
    <Routes>
      <Route
        path="/login"
        element={
          <GuestGuard>
            <LoginPage />
          </GuestGuard>
        }
      />
      <Route path="/register" element={<RegisterOwnerPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/update-password" element={<UpdatePasswordPage />} />
      <Route path="/verify-email" element={<VerifyEmailPage />} />
      <Route path="/accept-invitation" element={<AcceptInvitationPage />} />
      <Route path="/mfa-setup" element={<MfaSetupPage />} />
      <Route path="/session-ready" element={<SessionReadyPage />} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
