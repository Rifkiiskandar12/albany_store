import { supabase } from '../../../lib/supabase';

export interface SupplierItem {
  id: string;
  store_id: string;
  supplier_name: string;
  phone: string | null;
  address: string | null;
  notes: string | null;
  is_active: boolean;
  created_at: string;
}

export interface PurchaseLineItem {
  id: string;
  product_id: string;
  product_name_snapshot: string;
  unit_snapshot: string;
  quantity: number;
  unit_cost: number;
  subtotal: number;
}

export interface PurchaseItem {
  id: string;
  store_id: string;
  supplier_id: string;
  purchase_number: string;
  purchase_date: string;
  status: string;
  total_amount: number;
  created_at: string;
  supplier_name: string | null;
  items: PurchaseLineItem[];
}

export interface StockMovementItem {
  id: string;
  product_id: string;
  product_name: string | null;
  movement_type: string;
  quantity_delta: number;
  stock_before: number;
  stock_after: number;
  source_type: string;
  source_id: string | null;
  note: string | null;
  created_at: string;
}

export async function fetchSuppliers(storeId: string): Promise<SupplierItem[]> {
  const { data, error } = await supabase
    .from('suppliers')
    .select('id, store_id, supplier_name, phone, address, notes, is_active, created_at')
    .eq('store_id', storeId)
    .order('supplier_name', { ascending: true });

  if (error) throw error;
  return (data ?? []) as SupplierItem[];
}

export async function createSupplier(params: {
  supplierName: string;
  phone?: string;
  address?: string;
  notes?: string;
}): Promise<string> {
  const { data, error } = await supabase.rpc('create_supplier', {
    p_supplier_name: params.supplierName.trim(),
    p_phone: params.phone?.trim() || null,
    p_address: params.address?.trim() || null,
    p_notes: params.notes?.trim() || null,
  });
  if (error) throw error;
  return data as string;
}

export async function updateSupplier(params: {
  supplierId: string;
  supplierName: string;
  phone?: string;
  address?: string;
  notes?: string;
}): Promise<string> {
  const { data, error } = await supabase.rpc('update_supplier', {
    p_supplier_id: params.supplierId,
    p_supplier_name: params.supplierName.trim(),
    p_phone: params.phone?.trim() || null,
    p_address: params.address?.trim() || null,
    p_notes: params.notes?.trim() || null,
  });
  if (error) throw error;
  return data as string;
}

export async function setSupplierActive(supplierId: string, isActive: boolean): Promise<void> {
  const { error } = await supabase.rpc('set_supplier_active', {
    p_supplier_id: supplierId,
    p_is_active: isActive,
  });
  if (error) throw error;
}

export async function fetchPurchases(storeId: string): Promise<PurchaseItem[]> {
  const { data, error } = await supabase
    .from('purchases')
    .select(
      'id, store_id, supplier_id, purchase_number, purchase_date, status, total_amount, created_at, suppliers(supplier_name), purchase_items(id, product_id, product_name_snapshot, unit_snapshot, quantity, unit_cost, subtotal)'
    )
    .eq('store_id', storeId)
    .order('created_at', { ascending: false })
    .limit(50);

  if (error) throw error;

  return (data ?? []).map((row) => {
    const sup = Array.isArray(row.suppliers) ? row.suppliers[0] : row.suppliers;
    const rawItems = Array.isArray(row.purchase_items) ? row.purchase_items : [];
    return {
      id: row.id as string,
      store_id: row.store_id as string,
      supplier_id: row.supplier_id as string,
      purchase_number: row.purchase_number as string,
      purchase_date: row.purchase_date as string,
      status: row.status as string,
      total_amount: Number(row.total_amount ?? 0),
      created_at: row.created_at as string,
      supplier_name: (sup?.supplier_name as string | undefined) ?? null,
      items: rawItems.map((it) => ({
        id: it.id as string,
        product_id: it.product_id as string,
        product_name_snapshot: it.product_name_snapshot as string,
        unit_snapshot: it.unit_snapshot as string,
        quantity: Number(it.quantity ?? 0),
        unit_cost: Number(it.unit_cost ?? 0),
        subtotal: Number(it.subtotal ?? 0),
      })),
    };
  });
}

export async function createPurchaseDraft(params: {
  supplierId: string;
  purchaseNumber: string;
  purchaseDate: string;
  items: { product_id: string; quantity: number; unit_cost: number }[];
}): Promise<void> {
  const { error } = await supabase.rpc('create_purchase_draft', {
    p_supplier_id: params.supplierId,
    p_purchase_number: params.purchaseNumber.trim(),
    p_purchase_date: params.purchaseDate,
    p_items: params.items,
  });
  if (error) throw error;
}

export async function submitPurchase(purchaseId: string): Promise<void> {
  const { error } = await supabase.rpc('submit_purchase', {
    p_purchase_id: purchaseId,
  });
  if (error) throw error;
}

export async function confirmFullPurchaseReceipt(purchaseId: string): Promise<void> {
  const { error } = await supabase.rpc('confirm_full_purchase_receipt', {
    p_purchase_id: purchaseId,
  });
  if (error) throw error;
}

export async function cancelPurchase(purchaseId: string): Promise<void> {
  const { error } = await supabase.rpc('cancel_purchase', {
    p_purchase_id: purchaseId,
  });
  if (error) throw error;
}

export async function fetchStockMovements(storeId: string): Promise<StockMovementItem[]> {
  const { data, error } = await supabase
    .from('stock_movements')
    .select(
      'id, product_id, movement_type, quantity_delta, stock_before, stock_after, source_type, source_id, note, created_at, products(product_name)'
    )
    .eq('store_id', storeId)
    .order('created_at', { ascending: false })
    .limit(100);

  if (error) throw error;

  return (data ?? []).map((row) => {
    const prod = Array.isArray(row.products) ? row.products[0] : row.products;
    return {
      id: row.id as string,
      product_id: row.product_id as string,
      product_name: (prod?.product_name as string | undefined) ?? null,
      movement_type: row.movement_type as string,
      quantity_delta: Number(row.quantity_delta ?? 0),
      stock_before: Number(row.stock_before ?? 0),
      stock_after: Number(row.stock_after ?? 0),
      source_type: row.source_type as string,
      source_id: (row.source_id as string | null) ?? null,
      note: (row.note as string | null) ?? null,
      created_at: row.created_at as string,
    };
  });
}
