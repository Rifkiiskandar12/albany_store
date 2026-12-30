import { supabase } from '../../../lib/supabase';

export interface LowStockProduct {
  id: string;
  product_name: string;
  stock_on_hand: number;
  minimum_stock: number;
}

export interface ActiveOrderSummary {
  id: string;
  order_number: string;
  channel: string;
  order_status: string;
}

export interface OwnerDashboardData {
  salesCount: number;
  salesTotalAmount: number;
  lowStockProducts: LowStockProduct[];
  activeOrders: ActiveOrderSummary[];
}

export interface DigitalTransactionSummary {
  id: string;
  service_type: string;
  provider_name: string | null;
  customer_total: number;
  status: string;
  created_at: string;
}

export interface DigitalDashboardData {
  totalCount: number;
  successCount: number;
  recentTransactions: DigitalTransactionSummary[];
}

export interface AssignedDeliveryItem {
  id: string;
  order_id: string;
  delivery_status: string;
  delivery_type: string;
  order_number: string | null;
  customer_name: string | null;
}

export interface DeliveryDashboardData {
  totalAssigned: number;
  activeCount: number;
  deliveries: AssignedDeliveryItem[];
}

const SALES_PAGE_SIZE = 1000;

async function fetchAllStoreSales(
  storeId: string
): Promise<{ salesCount: number; salesTotalAmount: number }> {
  let from = 0;
  let salesCount = 0;
  let salesTotalAmount = 0;

  while (true) {
    const to = from + SALES_PAGE_SIZE - 1;
    const { data, error } = await supabase
      .from('sales')
      .select('id, total_amount')
      .eq('store_id', storeId)
      .order('id', { ascending: true })
      .range(from, to);

    if (error) throw error;

    const rows = data ?? [];
    salesCount += rows.length;
    for (const row of rows) {
      salesTotalAmount += Number(row.total_amount ?? 0);
    }

    if (rows.length < SALES_PAGE_SIZE) {
      break;
    }
    from += SALES_PAGE_SIZE;
  }

  return { salesCount, salesTotalAmount };
}

export async function fetchOwnerDashboard(storeId: string): Promise<OwnerDashboardData> {
  const [salesSummary, productsRes, ordersRes] = await Promise.all([
    fetchAllStoreSales(storeId),
    supabase
      .from('products')
      .select('id, product_name, stock_on_hand, minimum_stock')
      .eq('store_id', storeId)
      .eq('is_active', true),
    supabase
      .from('orders')
      .select('id, order_number, channel, order_status')
      .eq('store_id', storeId)
      .in('order_status', ['recorded', 'confirmed', 'preparing', 'ready_for_handover'])
      .order('created_at', { ascending: false })
      .limit(10),
  ]);

  if (productsRes.error) throw productsRes.error;
  if (ordersRes.error) throw ordersRes.error;

  const lowStockProducts = (productsRes.data ?? [])
    .map((p) => ({
      id: p.id as string,
      product_name: p.product_name as string,
      stock_on_hand: Number(p.stock_on_hand ?? 0),
      minimum_stock: Number(p.minimum_stock ?? 0),
    }))
    .filter((p) => p.stock_on_hand <= p.minimum_stock)
    .slice(0, 10);

  return {
    salesCount: salesSummary.salesCount,
    salesTotalAmount: salesSummary.salesTotalAmount,
    lowStockProducts,
    activeOrders: (ordersRes.data ?? []) as ActiveOrderSummary[],
  };
}

export async function fetchDigitalDashboard(storeId: string): Promise<DigitalDashboardData> {
  const [recentRes, successCountRes] = await Promise.all([
    supabase
      .from('digital_transactions')
      .select('id, service_type, provider_name, customer_total, status, created_at')
      .eq('store_id', storeId)
      .order('created_at', { ascending: false })
      .limit(10),
    supabase
      .from('digital_transactions')
      .select('id', { count: 'exact', head: true })
      .eq('store_id', storeId)
      .eq('status', 'success'),
  ]);

  if (recentRes.error) throw recentRes.error;
  if (successCountRes.error) throw successCountRes.error;

  const rows = (recentRes.data ?? []).map((row) => ({
    id: row.id as string,
    service_type: row.service_type as string,
    provider_name: (row.provider_name as string | null) ?? null,
    customer_total: Number(row.customer_total ?? 0),
    status: row.status as string,
    created_at: row.created_at as string,
  }));

  return {
    totalCount: rows.length,
    successCount: successCountRes.count ?? 0,
    recentTransactions: rows,
  };
}

export async function fetchDeliveryDashboard(
  storeId: string,
  memberId: string
): Promise<DeliveryDashboardData> {
  const { data, error } = await supabase
    .from('deliveries')
    .select('id, order_id, delivery_status, delivery_type, orders(order_number, customer_name)')
    .eq('store_id', storeId)
    .eq('assigned_member_id', memberId)
    .order('created_at', { ascending: false })
    .limit(10);

  if (error) throw error;

  const deliveries: AssignedDeliveryItem[] = (data ?? []).map((row) => {
    const orderJoin = Array.isArray(row.orders) ? row.orders[0] : row.orders;
    return {
      id: row.id as string,
      order_id: row.order_id as string,
      delivery_status: row.delivery_status as string,
      delivery_type: row.delivery_type as string,
      order_number: (orderJoin?.order_number as string | undefined) ?? null,
      customer_name: (orderJoin?.customer_name as string | undefined) ?? null,
    };
  });

  return {
    totalAssigned: deliveries.length,
    activeCount: deliveries.filter(
      (d) => d.delivery_status === 'assigned' || d.delivery_status === 'handed_over'
    ).length,
    deliveries,
  };
}
