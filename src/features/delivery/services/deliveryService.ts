import { supabase } from '../../../lib/supabase';
import type { AppRole } from '../../../types/domain';

export interface DeliveryRecord {
  id: string;
  order_id: string;
  delivery_type: string;
  delivery_status: string;
  courier_name: string | null;
  tracking_number: string | null;
  issue_note: string | null;
  order_number: string | null;
  customer_name: string | null;
  customer_contact: string | null;
  delivery_address: string | null;
}

export interface DeliveryOrderItemSummary {
  order_item_id: string;
  product_name: string;
  unit_name: string;
  quantity: number;
}

export async function fetchDeliveries(
  storeId: string,
  role: AppRole,
  memberId: string
): Promise<DeliveryRecord[]> {
  let query = supabase
    .from('deliveries')
    .select(
      'id, order_id, delivery_type, delivery_status, courier_name, tracking_number, issue_note, orders(order_number, customer_name, customer_contact, delivery_address)'
    )
    .eq('store_id', storeId)
    .order('created_at', { ascending: false })
    .limit(50);

  if (role === 'delivery_operator') {
    query = query.eq('assigned_member_id', memberId);
  }

  const { data, error } = await query;
  if (error) throw error;

  return (data ?? []).map((row) => {
    const ord = Array.isArray(row.orders) ? row.orders[0] : row.orders;
    return {
      id: row.id as string,
      order_id: row.order_id as string,
      delivery_type: row.delivery_type as string,
      delivery_status: row.delivery_status as string,
      courier_name: (row.courier_name as string | null) ?? null,
      tracking_number: (row.tracking_number as string | null) ?? null,
      issue_note: (row.issue_note as string | null) ?? null,
      order_number: (ord?.order_number as string | undefined) ?? null,
      customer_name: (ord?.customer_name as string | undefined) ?? null,
      customer_contact: (ord?.customer_contact as string | undefined) ?? null,
      delivery_address: (ord?.delivery_address as string | undefined) ?? null,
    };
  });
}

export async function fetchDeliveryOrderItems(
  orderId: string
): Promise<DeliveryOrderItemSummary[]> {
  const { data, error } = await supabase.rpc('get_my_delivery_order_items', {
    p_order_id: orderId,
  });
  if (error) throw error;
  return (data ?? []) as DeliveryOrderItemSummary[];
}

export async function updateMyDeliveryStatus(
  orderId: string,
  targetStatus: 'handed_over' | 'delivered' | 'issue',
  issueNote?: string
): Promise<void> {
  const { error } = await supabase.rpc('update_my_delivery_status', {
    p_order_id: orderId,
    p_target_status: targetStatus,
    p_issue_note: issueNote?.trim() || null,
  });
  if (error) throw error;
}
