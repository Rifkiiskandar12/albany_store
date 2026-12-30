import { createContext } from 'react';
import type { AppRole } from '../../../types/domain';
import type { MemberStatus } from '../../../types/tenant';

export interface TenantContextValue {
  memberId: string | null;
  storeId: string | null;
  storeName: string | null;
  role: AppRole | null;
  memberStatus: MemberStatus | null;
  loading: boolean;
  error: string | null;
  refreshTenant: () => Promise<void>;
}

export const TenantContext = createContext<TenantContextValue | undefined>(undefined);
