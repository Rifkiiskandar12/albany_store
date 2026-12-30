import { supabase } from '../../../lib/supabase';

export type PaymentMethod = 'cash' | 'bank_transfer' | 'qris' | 'e_wallet';

export interface SaleLineItem {
  id: string;
  product_id: string;
  product_name_snapshot: string;
  unit_snapshot: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
}

export interface SaleRecord {
  id: string;
  sale_number: string;
  sale_type: string;
  subtotal: number;
  discount_amount: number;
  total_amount: number;
  created_at: string;
  payment_method: string | null;
  items: SaleLineItem[];
}

export async function fetchSales(storeId: string): Promise<SaleRecord[]> {
  const { data, error } = await supabase
    .from('sales')
    .select(
      'id, sale_number, sale_type, subtotal, discount_amount, total_amount, created_at, sale_payments(payment_method), sale_items(id, product_id, product_name_snapshot, unit_snapshot, quantity, unit_price, subtotal)'
    )
    .eq('store_id', storeId)
    .order('created_at', { ascending: false })
    .limit(50);

  if (error) throw error;

  return (data ?? []).map((row) => {
    const pay = Array.isArray(row.sale_payments) ? row.sale_payments[0] : row.sale_payments;
    const rawItems = Array.isArray(row.sale_items) ? row.sale_items : [];
    return {
      id: row.id as string,
      sale_number: row.sale_number as string,
      sale_type: row.sale_type as string,
      subtotal: Number(row.subtotal ?? 0),
      discount_amount: Number(row.discount_amount ?? 0),
      total_amount: Number(row.total_amount ?? 0),
      created_at: row.created_at as string,
      payment_method: (pay?.payment_method as string | undefined) ?? null,
      items: rawItems.map((it) => ({
        id: it.id as string,
        product_id: it.product_id as string,
        product_name_snapshot: it.product_name_snapshot as string,
        unit_snapshot: it.unit_snapshot as string,
        quantity: Number(it.quantity ?? 0),
        unit_price: Number(it.unit_price ?? 0),
        subtotal: Number(it.subtotal ?? 0),
      })),
    };
  });
}

export async function createPosSale(params: {
  items: { product_id: string; quantity: number }[];
  paymentMethod: PaymentMethod;
  discountAmount?: number;
}): Promise<{ created_sale_id: string; created_sale_number: string }> {
  const { data, error } = await supabase.rpc('create_pos_sale', {
    p_items: params.items,
    p_payment_method: params.paymentMethod,
    p_discount_amount: params.discountAmount ?? 0,
  });

  if (error) throw error;
  const row = Array.isArray(data) ? data[0] : data;
  return {
    created_sale_id: row?.created_sale_id as string,
    created_sale_number: row?.created_sale_number as string,
  };
}
