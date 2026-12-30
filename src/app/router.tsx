import { Navigate, Route, Routes } from 'react-router-dom';
import { EmailVerifiedGuard } from '../components/guards/EmailVerifiedGuard';
import { GuestGuard } from '../components/guards/GuestGuard';
import { RoleGuard } from '../components/guards/RoleGuard';
import { TenantGuard } from '../components/guards/TenantGuard';
import { AcceptInvitationPage } from '../features/auth/AcceptInvitationPage';
import { AuthCallbackPage } from '../features/auth/AuthCallbackPage';
import { ForgotPasswordPage } from '../features/auth/ForgotPasswordPage';
import { LoginPage } from '../features/auth/LoginPage';
import { MfaSetupPage } from '../features/auth/MfaSetupPage';
import { RegisterOwnerPage } from '../features/auth/RegisterOwnerPage';
import { SessionReadyPage } from '../features/auth/SessionReadyPage';
import { UpdatePasswordPage } from '../features/auth/UpdatePasswordPage';
import { VerifyEmailPage } from '../features/auth/VerifyEmailPage';
import { DashboardPage } from '../features/dashboard/DashboardPage';
import { DeliveryPage } from '../features/delivery/DeliveryPage';
import { DigitalTransactionsPage } from '../features/digital-services/DigitalTransactionsPage';
import { CategoriesPage } from '../features/inventory/CategoriesPage';
import { InventoryPage } from '../features/inventory/InventoryPage';
import { ProductsPage } from '../features/inventory/ProductsPage';
import { OrdersPage } from '../features/orders/OrdersPage';
import { PurchasesPage } from '../features/procurement/PurchasesPage';
import { SuppliersPage } from '../features/procurement/SuppliersPage';
import { ReturnsPage } from '../features/returns/ReturnsPage';
import { SalesPage } from '../features/sales/SalesPage';
import { TeamManagementPage } from '../features/team/TeamManagementPage';

export function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<AuthCallbackPage />} />
      <Route path="/auth/callback" element={<AuthCallbackPage />} />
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
      <Route
        path="/session-ready"
        element={
          <EmailVerifiedGuard>
            <SessionReadyPage />
          </EmailVerifiedGuard>
        }
      />
      <Route
        path="/dashboard"
        element={
          <EmailVerifiedGuard>
            <TenantGuard>
              <RoleGuard
                allowedRoles={['owner', 'digital_service_operator', 'delivery_operator']}
              >
                <DashboardPage />
              </RoleGuard>
            </TenantGuard>
          </EmailVerifiedGuard>
        }
      />
      <Route
        path="/products"
        element={
          <EmailVerifiedGuard>
            <TenantGuard>
              <RoleGuard allowedRoles={['owner']}>
                <ProductsPage />
              </RoleGuard>
            </TenantGuard>
          </EmailVerifiedGuard>
        }
      />
      <Route
        path="/categories"
        element={
          <EmailVerifiedGuard>
            <TenantGuard>
              <RoleGuard allowedRoles={['owner']}>
                <CategoriesPage />
              </RoleGuard>
            </TenantGuard>
          </EmailVerifiedGuard>
        }
      />
      <Route
        path="/inventory"
        element={
          <EmailVerifiedGuard>
            <TenantGuard>
              <RoleGuard allowedRoles={['owner']}>
                <InventoryPage />
              </RoleGuard>
            </TenantGuard>
          </EmailVerifiedGuard>
        }
      />
      <Route
        path="/suppliers"
        element={
          <EmailVerifiedGuard>
            <TenantGuard>
              <RoleGuard allowedRoles={['owner']}>
                <SuppliersPage />
              </RoleGuard>
            </TenantGuard>
          </EmailVerifiedGuard>
        }
      />
      <Route
        path="/purchases"
        element={
          <EmailVerifiedGuard>
            <TenantGuard>
              <RoleGuard allowedRoles={['owner']}>
                <PurchasesPage />
              </RoleGuard>
            </TenantGuard>
          </EmailVerifiedGuard>
        }
      />
      <Route
        path="/sales"
        element={
          <EmailVerifiedGuard>
            <TenantGuard>
              <RoleGuard allowedRoles={['owner']}>
                <SalesPage />
              </RoleGuard>
            </TenantGuard>
          </EmailVerifiedGuard>
        }
      />
      <Route
        path="/digital-transactions"
        element={
          <EmailVerifiedGuard>
            <TenantGuard>
              <RoleGuard allowedRoles={['owner', 'digital_service_operator']}>
                <DigitalTransactionsPage />
              </RoleGuard>
            </TenantGuard>
          </EmailVerifiedGuard>
        }
      />
      <Route
        path="/deliveries"
        element={
          <EmailVerifiedGuard>
            <TenantGuard>
              <RoleGuard allowedRoles={['owner', 'delivery_operator']}>
                <DeliveryPage />
              </RoleGuard>
            </TenantGuard>
          </EmailVerifiedGuard>
        }
      />
      <Route
        path="/orders"
        element={
          <EmailVerifiedGuard>
            <TenantGuard>
              <RoleGuard allowedRoles={['owner']}>
                <OrdersPage />
              </RoleGuard>
            </TenantGuard>
          </EmailVerifiedGuard>
        }
      />
      <Route
        path="/returns"
        element={
          <EmailVerifiedGuard>
            <TenantGuard>
              <RoleGuard allowedRoles={['owner']}>
                <ReturnsPage />
              </RoleGuard>
            </TenantGuard>
          </EmailVerifiedGuard>
        }
      />
      <Route
        path="/team"
        element={
          <EmailVerifiedGuard>
            <TenantGuard>
              <RoleGuard allowedRoles={['owner']}>
                <TeamManagementPage />
              </RoleGuard>
            </TenantGuard>
          </EmailVerifiedGuard>
        }
      />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
