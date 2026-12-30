import { supabase } from '../../../lib/supabase';

export type OrderChannel = 'shopee' | 'whatsapp';

export interface OrderLineItem {
  id: string;
  product_id: string;
  product_name_snapshot: string;
  unit_snapshot: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
}

export interface OrderRecord {
  id: string;
  order_number: string;
  channel: OrderChannel;
  order_status: string;
  customer_name: string | null;
  customer_contact: string | null;
  delivery_address: string | null;
  external_order_reference: string | null;
  total_amount: number;
  created_at: string;
  items: OrderLineItem[];
  delivery_status: string | null;
  delivery_type: string | null;
  assigned_member_id: string | null;
}

export async function fetchOrders(storeId: string): Promise<OrderRecord[]> {
  const { data, error } = await supabase
    .from('orders')
    .select(
      'id, order_number, channel, order_status, customer_name, customer_contact, delivery_address, external_order_reference, total_amount, created_at, order_items(id, product_id, product_name_snapshot, unit_snapshot, quantity, unit_price, subtotal), deliveries(delivery_status, delivery_type, assigned_member_id)'
    )
    .eq('store_id', storeId)
    .order('created_at', { ascending: false })
    .limit(50);

  if (error) throw error;

  return (data ?? []).map((row) => {
    const rawItems = Array.isArray(row.order_items) ? row.order_items : [];
    const del = Array.isArray(row.deliveries) ? row.deliveries[0] : row.deliveries;
    return {
      id: row.id as string,
      order_number: row.order_number as string,
      channel: row.channel as OrderChannel,
      order_status: row.order_status as string,
      customer_name: (row.customer_name as string | null) ?? null,
      customer_contact: (row.customer_contact as string | null) ?? null,
      delivery_address: (row.delivery_address as string | null) ?? null,
      external_order_reference: (row.external_order_reference as string | null) ?? null,
      total_amount: Number(row.total_amount ?? 0),
      created_at: row.created_at as string,
      items: rawItems.map((it) => ({
        id: it.id as string,
        product_id: it.product_id as string,
        product_name_snapshot: it.product_name_snapshot as string,
        unit_snapshot: it.unit_snapshot as string,
        quantity: Number(it.quantity ?? 0),
        unit_price: Number(it.unit_price ?? 0),
        subtotal: Number(it.subtotal ?? 0),
      })),
      delivery_status: (del?.delivery_status as string | undefined) ?? null,
      delivery_type: (del?.delivery_type as string | undefined) ?? null,
      assigned_member_id: (del?.assigned_member_id as string | undefined) ?? null,
    };
  });
}

export async function createOrder(params: {
  channel: OrderChannel;
  items: { product_id: string; quantity: number }[];
  customerName?: string;
  customerContact?: string;
  deliveryAddress?: string;
  externalOrderReference?: string;
  notes?: string;
}): Promise<void> {
  const { error } = await supabase.rpc('create_order', {
    p_channel: params.channel,
    p_items: params.items,
    p_customer_name: params.customerName?.trim() || null,
    p_customer_contact: params.customerContact?.trim() || null,
    p_delivery_address: params.deliveryAddress?.trim() || null,
    p_external_order_reference: params.externalOrderReference?.trim() || null,
    p_notes: params.notes?.trim() || null,
  });
  if (error) throw error;
}

export async function confirmOrderWithReservation(orderId: string): Promise<void> {
  const { error } = await supabase.rpc('confirm_order_with_reservation', {
    p_order_id: orderId,
  });
  if (error) throw error;
}

export async function setOrderPreparationStatus(
  orderId: string,
  targetStatus: 'preparing' | 'ready_for_handover'
): Promise<void> {
  const { error } = await supabase.rpc('set_order_preparation_status', {
    p_order_id: orderId,
    p_target_status: targetStatus,
  });
  if (error) throw error;
}

export async function handoverOrder(orderId: string): Promise<void> {
  const { error } = await supabase.rpc('handover_order', {
    p_order_id: orderId,
  });
  if (error) throw error;
}

export async function cancelOrder(orderId: string): Promise<void> {
  const { error } = await supabase.rpc('cancel_order', {
    p_order_id: orderId,
  });
  if (error) throw error;
}

export async function assignOrderDelivery(params: {
  orderId: string;
  deliveryType: 'platform_courier' | 'store_delivery' | 'customer_pickup';
  assignedMemberId?: string | null;
  courierName?: string | null;
  trackingNumber?: string | null;
}): Promise<void> {
  const { error } = await supabase.rpc('assign_order_delivery', {
    p_order_id: params.orderId,
    p_delivery_type: params.deliveryType,
    p_assigned_member_id: params.assignedMemberId || null,
    p_courier_name: params.courierName?.trim() || null,
    p_tracking_number: params.trackingNumber?.trim() || null,
  });
  if (error) throw error;
}
