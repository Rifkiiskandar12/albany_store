import { supabase } from '../../../lib/supabase';

export interface SalesReturnLine {
  id: string;
  sale_item_id: string;
  product_id: string;
  quantity_requested: number;
  quantity_received: number;
  quantity_sellable: number;
  quantity_restocked: number;
}

export interface SalesReturnRecord {
  id: string;
  return_number: string;
  sale_id: string;
  sale_number: string | null;
  status: string;
  reason: string;
  refund_amount_recorded: number | null;
  refund_note: string | null;
  created_at: string;
  items: SalesReturnLine[];
}

export async function fetchSalesReturns(storeId: string): Promise<SalesReturnRecord[]> {
  const { data, error } = await supabase
    .from('sales_returns')
    .select(
      'id, return_number, sale_id, status, reason, refund_amount_recorded, refund_note, created_at, sales(sale_number), sales_return_items(id, sale_item_id, product_id, quantity_requested, quantity_received, quantity_sellable, quantity_restocked)'
    )
    .eq('store_id', storeId)
    .order('created_at', { ascending: false })
    .limit(50);

  if (error) throw error;

  return (data ?? []).map((row) => {
    const saleJoin = Array.isArray(row.sales) ? row.sales[0] : row.sales;
    const rawItems = Array.isArray(row.sales_return_items) ? row.sales_return_items : [];
    return {
      id: row.id as string,
      return_number: row.return_number as string,
      sale_id: row.sale_id as string,
      sale_number: (saleJoin?.sale_number as string | undefined) ?? null,
      status: row.status as string,
      reason: row.reason as string,
      refund_amount_recorded:
        row.refund_amount_recorded !== null && row.refund_amount_recorded !== undefined
          ? Number(row.refund_amount_recorded)
          : null,
      refund_note: (row.refund_note as string | null) ?? null,
      created_at: row.created_at as string,
      items: rawItems.map((it) => ({
        id: it.id as string,
        sale_item_id: it.sale_item_id as string,
        product_id: it.product_id as string,
        quantity_requested: Number(it.quantity_requested ?? 0),
        quantity_received: Number(it.quantity_received ?? 0),
        quantity_sellable: Number(it.quantity_sellable ?? 0),
        quantity_restocked: Number(it.quantity_restocked ?? 0),
      })),
    };
  });
}

export async function createSalesReturn(params: {
  saleId: string;
  reason: string;
  items: { sale_item_id: string; quantity_requested: number }[];
}): Promise<void> {
  const { error } = await supabase.rpc('create_sales_return', {
    p_sale_id: params.saleId,
    p_reason: params.reason.trim(),
    p_items: params.items,
  });
  if (error) throw error;
}

export async function receiveSalesReturn(returnId: string): Promise<void> {
  const { error } = await supabase.rpc('receive_sales_return', {
    p_return_id: returnId,
  });
  if (error) throw error;
}

export async function inspectSalesReturn(
  returnId: string,
  items: { sale_return_item_id: string; quantity_received: number; quantity_sellable: number }[]
): Promise<void> {
  const { error } = await supabase.rpc('inspect_sales_return', {
    p_return_id: returnId,
    p_items: items,
  });
  if (error) throw error;
}

export async function completeSalesReturn(
  returnId: string,
  refundAmount?: number | null,
  refundNote?: string | null
): Promise<void> {
  const { error } = await supabase.rpc('complete_sales_return', {
    p_return_id: returnId,
    p_refund_amount_recorded: refundAmount ?? null,
    p_refund_note: refundNote?.trim() || null,
  });
  if (error) throw error;
}

export async function cancelSalesReturn(returnId: string): Promise<void> {
  const { error } = await supabase.rpc('cancel_sales_return', {
    p_return_id: returnId,
  });
  if (error) throw error;
}
