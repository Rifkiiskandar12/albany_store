import { supabase } from '../../../lib/supabase';
import type { AppRole } from '../../../types/domain';
import type { MemberStatus } from '../../../types/tenant';

export interface StoreInvitationItem {
  invitation_id: string;
  invitee_email: string;
  invited_role: AppRole;
  invitation_status: string;
  created_at: string;
  expires_at: string;
  accepted_at: string | null;
  revoked_at: string | null;
}

export interface CreateInvitationResult {
  created_invitation_id: string;
  invitation_expires_at: string;
  email_sent: boolean;
  invitation_link?: string;
}

export interface StoreMemberItem {
  id: string;
  user_id: string;
  role: AppRole;
  status: MemberStatus;
  created_at: string;
}

export async function fetchStoreInvitations(): Promise<StoreInvitationItem[]> {
  const { data, error } = await supabase.rpc('get_my_store_invitations');
  if (error) throw error;
  return (data ?? []) as StoreInvitationItem[];
}

export async function createStoreInvitation(
  inviteeEmail: string,
  role: Exclude<AppRole, 'owner'>
): Promise<CreateInvitationResult> {
  const { data, error } = await supabase.functions.invoke('create-store-invitation', {
    body: {
      invitee_email: inviteeEmail.trim(),
      role,
    },
  });

  if (error) throw error;
  if (data?.error) throw new Error(data.error);
  return data as CreateInvitationResult;
}

export async function revokeStoreInvitation(invitationId: string): Promise<void> {
  const { error } = await supabase.rpc('revoke_store_invitation', {
    p_invitation_id: invitationId,
  });
  if (error) throw error;
}

export async function acceptStoreInvitation(token: string): Promise<void> {
  const { data, error } = await supabase.functions.invoke('accept-store-invitation', {
    body: { token: token.trim() },
  });

  if (error) throw error;
  if (data?.error) throw new Error(data.error);
}

export async function fetchStoreMembers(storeId: string): Promise<StoreMemberItem[]> {
  const { data, error } = await supabase
    .from('store_members')
    .select('id, user_id, role, status, created_at')
    .eq('store_id', storeId)
    .order('created_at', { ascending: true });

  if (error) throw error;
  return (data ?? []) as StoreMemberItem[];
}

export async function setStoreMemberStatus(
  memberId: string,
  newStatus: MemberStatus
): Promise<void> {
  const { error } = await supabase.rpc('set_store_member_status', {
    p_member_id: memberId,
    p_new_status: newStatus,
  });
  if (error) throw error;
}
