import type { AppRole } from './domain';

export type MemberStatus = 'active' | 'inactive';

export interface TenantInfo {
  memberId: string;
  storeId: string;
  storeName: string;
  role: AppRole;
  memberStatus: MemberStatus;
}
