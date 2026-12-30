import { AppShell } from '../../components/layout/AppShell';
import { useTenant } from '../tenant/hooks/useTenant';
import { DeliveryDashboard } from './components/DeliveryDashboard';
import { DigitalDashboard } from './components/DigitalDashboard';
import { OwnerDashboard } from './components/OwnerDashboard';

export function DashboardPage() {
  const { role } = useTenant();

  return (
    <AppShell>
      {role === 'owner' ? <OwnerDashboard /> : null}
      {role === 'digital_service_operator' ? <DigitalDashboard /> : null}
      {role === 'delivery_operator' ? <DeliveryDashboard /> : null}
    </AppShell>
  );
}
