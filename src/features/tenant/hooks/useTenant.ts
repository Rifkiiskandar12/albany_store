import { useContext } from 'react';
import { TenantContext } from '../context/tenantContextObject';
import type { TenantContextValue } from '../context/tenantContextObject';

export function useTenant(): TenantContextValue {
  const context = useContext(TenantContext);
  if (!context) {
    throw new Error('useTenant must be used within a TenantProvider');
  }
  return context;
}
