import { supabase } from '../../../lib/supabase';

export interface CategoryItem {
  id: string;
  store_id: string;
  category_name: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
}

export interface UnitItem {
  id: string;
  store_id: string;
  unit_name: string;
  abbreviation: string;
  is_active: boolean;
}

export interface ProductItem {
  id: string;
  store_id: string;
  category_id: string | null;
  unit_id: string;
  sku: string | null;
  product_name: string;
  purchase_price_last: number | null;
  selling_price: number;
  stock_on_hand: number;
  minimum_stock: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  reserved_stock: number;
  available_stock: number;
  category_name: string | null;
  unit_name: string | null;
  unit_abbreviation: string | null;
}

export async function fetchCategories(storeId: string): Promise<CategoryItem[]> {
  const { data, error } = await supabase
    .from('categories')
    .select('id, store_id, category_name, description, is_active, created_at')
    .eq('store_id', storeId)
    .order('category_name', { ascending: true });

  if (error) throw error;
  return (data ?? []) as CategoryItem[];
}

export async function createCategory(
  categoryName: string,
  description?: string
): Promise<string> {
  const { data, error } = await supabase.rpc('create_category', {
    p_category_name: categoryName.trim(),
    p_description: description?.trim() || null,
  });
  if (error) throw error;
  return data as string;
}

export async function updateCategory(
  storeId: string,
  categoryId: string,
  categoryName: string,
  description?: string
): Promise<void> {
  const { error } = await supabase
    .from('categories')
    .update({
      category_name: categoryName.trim(),
      description: description?.trim() || null,
    })
    .eq('id', categoryId)
    .eq('store_id', storeId);

  if (error) throw error;
}

export async function setCategoryActive(
  storeId: string,
  categoryId: string,
  isActive: boolean
): Promise<void> {
  const { error } = await supabase
    .from('categories')
    .update({ is_active: isActive })
    .eq('id', categoryId)
    .eq('store_id', storeId);

  if (error) throw error;
}

export async function fetchUnits(storeId: string): Promise<UnitItem[]> {
  const { data, error } = await supabase
    .from('units')
    .select('id, store_id, unit_name, abbreviation, is_active')
    .eq('store_id', storeId)
    .eq('is_active', true)
    .order('unit_name', { ascending: true });

  if (error) throw error;
  return (data ?? []) as UnitItem[];
}

export async function createUnit(unitName: string, abbreviation: string): Promise<string> {
  const { data, error } = await supabase.rpc('create_unit', {
    p_unit_name: unitName.trim(),
    p_abbreviation: abbreviation.trim(),
  });
  if (error) throw error;
  return data as string;
}

export async function fetchProducts(storeId: string): Promise<ProductItem[]> {
  const [productsRes, reservationsRes] = await Promise.all([
    supabase
      .from('products')
      .select(
        'id, store_id, category_id, unit_id, sku, product_name, purchase_price_last, selling_price, stock_on_hand, minimum_stock, is_active, created_at, updated_at, categories(category_name), units(unit_name, abbreviation)'
      )
      .eq('store_id', storeId)
      .order('product_name', { ascending: true }),
    supabase
      .from('stock_reservations')
      .select('product_id, quantity')
      .eq('store_id', storeId)
      .eq('status', 'active'),
  ]);

  if (productsRes.error) throw productsRes.error;
  if (reservationsRes.error) throw reservationsRes.error;

  const reservedMap = new Map<string, number>();
  for (const r of reservationsRes.data ?? []) {
    const pid = r.product_id as string;
    reservedMap.set(pid, (reservedMap.get(pid) ?? 0) + Number(r.quantity ?? 0));
  }

  return (productsRes.data ?? []).map((row) => {
    const cat = Array.isArray(row.categories) ? row.categories[0] : row.categories;
    const unit = Array.isArray(row.units) ? row.units[0] : row.units;
    const stockOnHand = Number(row.stock_on_hand ?? 0);
    const reserved = reservedMap.get(row.id as string) ?? 0;

    return {
      id: row.id as string,
      store_id: row.store_id as string,
      category_id: (row.category_id as string | null) ?? null,
      unit_id: row.unit_id as string,
      sku: (row.sku as string | null) ?? null,
      product_name: row.product_name as string,
      purchase_price_last:
        row.purchase_price_last !== null && row.purchase_price_last !== undefined
          ? Number(row.purchase_price_last)
          : null,
      selling_price: Number(row.selling_price ?? 0),
      stock_on_hand: stockOnHand,
      minimum_stock: Number(row.minimum_stock ?? 0),
      is_active: Boolean(row.is_active),
      created_at: row.created_at as string,
      updated_at: row.updated_at as string,
      reserved_stock: reserved,
      available_stock: stockOnHand - reserved,
      category_name: (cat?.category_name as string | undefined) ?? null,
      unit_name: (unit?.unit_name as string | undefined) ?? null,
      unit_abbreviation: (unit?.abbreviation as string | undefined) ?? null,
    };
  });
}

export interface CreateProductParams {
  productName: string;
  unitId: string;
  sellingPrice: number;
  initialStock: number;
  minimumStock: number;
  categoryId?: string | null;
  sku?: string | null;
  purchasePriceLast?: number | null;
}

export async function createProduct(params: CreateProductParams): Promise<void> {
  const { error } = await supabase.rpc('create_product', {
    p_product_name: params.productName.trim(),
    p_unit_id: params.unitId,
    p_selling_price: params.sellingPrice,
    p_initial_stock: params.initialStock,
    p_minimum_stock: params.minimumStock,
    p_category_id: params.categoryId || null,
    p_sku: params.sku?.trim() || null,
    p_purchase_price_last: params.purchasePriceLast ?? null,
  });

  if (error) throw error;
}

export interface UpdateProductParams {
  storeId: string;
  productId: string;
  productName: string;
  unitId: string;
  sellingPrice: number;
  minimumStock: number;
  categoryId?: string | null;
  sku?: string | null;
}

export async function updateProduct(params: UpdateProductParams): Promise<void> {
  const { error } = await supabase
    .from('products')
    .update({
      product_name: params.productName.trim(),
      unit_id: params.unitId,
      selling_price: params.sellingPrice,
      minimum_stock: params.minimumStock,
      category_id: params.categoryId || null,
      sku: params.sku?.trim() || null,
    })
    .eq('id', params.productId)
    .eq('store_id', params.storeId);

  if (error) throw error;
}

export async function setProductActive(
  storeId: string,
  productId: string,
  isActive: boolean
): Promise<void> {
  const { error } = await supabase
    .from('products')
    .update({ is_active: isActive })
    .eq('id', productId)
    .eq('store_id', storeId);

  if (error) throw error;
}
