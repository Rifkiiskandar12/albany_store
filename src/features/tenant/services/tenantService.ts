import { supabase } from '../../../lib/supabase';
import type { AppRole } from '../../../types/domain';
import type { MemberStatus, TenantInfo } from '../../../types/tenant';

interface StoreJoinRow {
  id: string;
  store_name: string;
  status: string;
}

interface StoreMemberRow {
  id: string;
  store_id: string;
  role: AppRole;
  status: MemberStatus;
  stores: StoreJoinRow | StoreJoinRow[] | null;
}

export async function fetchUserTenant(userId: string): Promise<TenantInfo | null> {
  const { data, error } = await supabase
    .from('store_members')
    .select('id, store_id, role, status, stores(id, store_name, status)')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  if (!data) {
    return null;
  }

  const row = data as unknown as StoreMemberRow;
  const storeObj = Array.isArray(row.stores) ? row.stores[0] : row.stores;

  return {
    memberId: row.id,
    storeId: row.store_id,
    storeName: storeObj?.store_name ?? '',
    role: row.role,
    memberStatus: row.status,
  };
}
