import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '../../components/layout/AppShell';
import { useTenant } from '../tenant/hooks/useTenant';
import {
  createProduct,
  fetchCategories,
  fetchProducts,
  fetchUnits,
  setProductActive,
  updateProduct,
} from './services/catalogService';
import type { CategoryItem, ProductItem, UnitItem } from './services/catalogService';

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value);
}

export function ProductsPage() {
  const { storeId } = useTenant();
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [units, setUnits] = useState<UnitItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'inactive'>('all');

  const [selectedProduct, setSelectedProduct] = useState<ProductItem | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [productName, setProductName] = useState('');
  const [sku, setSku] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [unitId, setUnitId] = useState('');
  const [sellingPrice, setSellingPrice] = useState('');
  const [purchasePriceLast, setPurchasePriceLast] = useState('');
  const [initialStock, setInitialStock] = useState('0');
  const [minimumStock, setMinimumStock] = useState('0');
  const [submitting, setSubmitting] = useState(false);

  const reload = useCallback(async () => {
    if (!storeId) return;
    setError(null);
    try {
      const [prods, cats, uns] = await Promise.all([
        fetchProducts(storeId),
        fetchCategories(storeId),
        fetchUnits(storeId),
      ]);
      setProducts(prods);
      setCategories(cats);
      setUnits(uns);
    } catch {
      setError('Gagal memuat data produk.');
    } finally {
      setLoading(false);
    }
  }, [storeId]);

  useEffect(() => {
    if (!storeId) return;
    let active = true;

    Promise.all([fetchProducts(storeId), fetchCategories(storeId), fetchUnits(storeId)])
      .then(([prods, cats, uns]) => {
        if (!active) return;
        setProducts(prods);
        setCategories(cats);
        setUnits(uns);
        setError(null);
      })
      .catch(() => {
        if (!active) return;
        setError('Gagal memuat data produk.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [storeId]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (filterStatus === 'active' && !p.is_active) return false;
      if (filterStatus === 'inactive' && p.is_active) return false;
      if (filterCategory !== 'all' && p.category_id !== filterCategory) return false;
      if (q) {
        const matchName = p.product_name.toLowerCase().includes(q);
        const matchSku = (p.sku ?? '').toLowerCase().includes(q);
        if (!matchName && !matchSku) return false;
      }
      return true;
    });
  }, [products, search, filterCategory, filterStatus]);

  const openCreateForm = () => {
    setEditingId(null);
    setProductName('');
    setSku('');
    setCategoryId('');
    setUnitId(units[0]?.id ?? '');
    setSellingPrice('');
    setPurchasePriceLast('');
    setInitialStock('0');
    setMinimumStock('0');
    setShowForm(true);
  };

  const openEditForm = (p: ProductItem) => {
    setEditingId(p.id);
    setProductName(p.product_name);
    setSku(p.sku ?? '');
    setCategoryId(p.category_id ?? '');
    setUnitId(p.unit_id);
    setSellingPrice(String(p.selling_price));
    setPurchasePriceLast(p.purchase_price_last !== null ? String(p.purchase_price_last) : '');
    setInitialStock(String(p.stock_on_hand));
    setMinimumStock(String(p.minimum_stock));
    setShowForm(true);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!storeId) return;
    setError(null);

    if (!productName.trim()) {
      setError('Nama produk wajib diisi.');
      return;
    }
    if (!unitId) {
      setError('Satuan dasar wajib dipilih.');
      return;
    }
    const priceNum = Number(sellingPrice);
    if (Number.isNaN(priceNum) || priceNum < 0) {
      setError('Harga jual tidak valid.');
      return;
    }
    const minStockNum = Number(minimumStock);
    if (Number.isNaN(minStockNum) || minStockNum < 0) {
      setError('Stok minimum tidak valid.');
      return;
    }

    setSubmitting(true);
    try {
      if (editingId) {
        await updateProduct({
          storeId,
          productId: editingId,
          productName,
          unitId,
          sellingPrice: priceNum,
          minimumStock: minStockNum,
          categoryId: categoryId || null,
          sku: sku || null,
        });
      } else {
        const initStockNum = Number(initialStock);
        const purchaseNum = purchasePriceLast.trim() ? Number(purchasePriceLast) : null;
        await createProduct({
          productName,
          unitId,
          sellingPrice: priceNum,
          initialStock: Number.isNaN(initStockNum) ? 0 : initStockNum,
          minimumStock: minStockNum,
          categoryId: categoryId || null,
          sku: sku || null,
          purchasePriceLast: purchaseNum,
        });
      }
      setShowForm(false);
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan produk.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (p: ProductItem) => {
    if (!storeId) return;
    setError(null);
    try {
      await setProductActive(storeId, p.id, !p.is_active);
      await reload();
    } catch {
      setError('Gagal mengubah status produk.');
    }
  };

  return (
    <AppShell>
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-albany-green">Master Data Produk</h2>
          <div className="flex items-center gap-2">
            <Link
              to="/categories"
              className="rounded-xl border border-albany-green px-3 py-1.5 text-xs font-semibold text-albany-green hover:bg-albany-green/5"
            >
              Kelola Kategori
            </Link>
            <button
              type="button"
              onClick={openCreateForm}
              className="rounded-xl bg-albany-green px-3 py-1.5 text-xs font-semibold text-white hover:opacity-95 cursor-pointer"
            >
              + Tambah Produk
            </button>
          </div>
        </div>

        {error ? (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        ) : null}

        {showForm ? (
          <section className="rounded-2xl bg-white p-4 border border-stone-200 shadow-xs">
            <h3 className="text-sm font-semibold text-albany-green mb-3">
              {editingId ? 'Edit Produk' : 'Tambah Produk Baru'}
            </h3>
            <form onSubmit={handleSubmit} className="space-y-3 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  placeholder="Nama produk *"
                  disabled={submitting}
                  className="rounded-xl border border-stone-300 px-3 py-2 focus:border-albany-green focus:outline-none"
                />
                <input
                  type="text"
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  placeholder="SKU (opsional)"
                  disabled={submitting}
                  className="rounded-xl border border-stone-300 px-3 py-2 focus:border-albany-green focus:outline-none"
                />
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  disabled={submitting}
                  className="rounded-xl border border-stone-300 px-3 py-2 bg-white focus:border-albany-green focus:outline-none"
                >
                  <option value="">Tanpa Kategori</option>
                  {categories
                    .filter((c) => c.is_active)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.category_name}
                      </option>
                    ))}
                </select>
                <select
                  value={unitId}
                  onChange={(e) => setUnitId(e.target.value)}
                  disabled={submitting}
                  className="rounded-xl border border-stone-300 px-3 py-2 bg-white focus:border-albany-green focus:outline-none"
                >
                  <option value="">Pilih Satuan Dasar *</option>
                  {units.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.unit_name} ({u.abbreviation})
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min="0"
                  value={sellingPrice}
                  onChange={(e) => setSellingPrice(e.target.value)}
                  placeholder="Harga jual *"
                  disabled={submitting}
                  className="rounded-xl border border-stone-300 px-3 py-2 focus:border-albany-green focus:outline-none"
                />
                <input
                  type="number"
                  min="0"
                  value={minimumStock}
                  onChange={(e) => setMinimumStock(e.target.value)}
                  placeholder="Stok minimum"
                  disabled={submitting}
                  className="rounded-xl border border-stone-300 px-3 py-2 focus:border-albany-green focus:outline-none"
                />
                {!editingId ? (
                  <>
                    <input
                      type="number"
                      min="0"
                      value={initialStock}
                      onChange={(e) => setInitialStock(e.target.value)}
                      placeholder="Stok awal"
                      disabled={submitting}
                      className="rounded-xl border border-stone-300 px-3 py-2 focus:border-albany-green focus:outline-none"
                    />
                    <input
                      type="number"
                      min="0"
                      value={purchasePriceLast}
                      onChange={(e) => setPurchasePriceLast(e.target.value)}
                      placeholder="Harga beli terakhir (opsional)"
                      disabled={submitting}
                      className="rounded-xl border border-stone-300 px-3 py-2 focus:border-albany-green focus:outline-none"
                    />
                  </>
                ) : null}
              </div>

              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-albany-green px-4 py-2 font-semibold text-white hover:opacity-95 disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? 'Menyimpan...' : 'Simpan Produk'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="rounded-xl border border-stone-300 px-4 py-2 font-medium text-stone-700 hover:bg-stone-50 cursor-pointer"
                >
                  Batal
                </button>
              </div>
            </form>
          </section>
        ) : null}

        {selectedProduct ? (
          <section className="rounded-2xl bg-white p-4 border border-albany-gold shadow-xs text-sm space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-albany-green">{selectedProduct.product_name}</h3>
              <button
                type="button"
                onClick={() => setSelectedProduct(null)}
                className="text-xs text-stone-500 underline cursor-pointer"
              >
                Tutup
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs text-stone-600">
              <p>SKU: {selectedProduct.sku ?? '-'}</p>
              <p>Kategori: {selectedProduct.category_name ?? '-'}</p>
              <p>Satuan: {selectedProduct.unit_name ?? '-'}</p>
              <p>Harga Jual: {formatCurrency(selectedProduct.selling_price)}</p>
              <p>
                Harga Beli Terakhir:{' '}
                {selectedProduct.purchase_price_last !== null
                  ? formatCurrency(selectedProduct.purchase_price_last)
                  : '-'}
              </p>
              <p>Stok Fisik: {selectedProduct.stock_on_hand}</p>
              <p>Terreservasi: {selectedProduct.reserved_stock}</p>
              <p>Tersedia: {selectedProduct.available_stock}</p>
              <p>Stok Minimum: {selectedProduct.minimum_stock}</p>
            </div>
          </section>
        ) : null}

        <section className="rounded-2xl bg-white p-4 border border-stone-200 shadow-xs space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-sm">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama produk atau SKU..."
              className="rounded-xl border border-stone-300 px-3 py-2 focus:border-albany-green focus:outline-none"
            />
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="rounded-xl border border-stone-300 px-3 py-2 bg-white focus:border-albany-green focus:outline-none"
            >
              <option value="all">Semua Kategori</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.category_name}
                </option>
              ))}
            </select>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as 'all' | 'active' | 'inactive')}
              className="rounded-xl border border-stone-300 px-3 py-2 bg-white focus:border-albany-green focus:outline-none"
            >
              <option value="all">Semua Status</option>
              <option value="active">Aktif</option>
              <option value="inactive">Nonaktif</option>
            </select>
          </div>

          {loading ? (
            <p className="text-sm text-stone-500">Memuat produk...</p>
          ) : filteredProducts.length === 0 ? (
            <p className="text-sm text-stone-500">Belum ada produk yang sesuai.</p>
          ) : (
            <ul className="divide-y divide-stone-100 text-sm">
              {filteredProducts.map((p) => (
                <li key={p.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-stone-800 truncate">{p.product_name}</p>
                    <p className="text-xs text-stone-500">
                      {formatCurrency(p.selling_price)} • Tersedia: {p.available_stock}{' '}
                      {p.unit_abbreviation ?? ''}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <span className="rounded-full bg-albany-cream px-2 py-0.5 text-xs font-medium text-albany-green">
                      {p.is_active ? 'Aktif' : 'Nonaktif'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedProduct(p)}
                      className="rounded-lg border border-stone-300 px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-50 cursor-pointer"
                    >
                      Detail
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditForm(p)}
                      className="rounded-lg border border-stone-300 px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-50 cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleToggleActive(p)}
                      className="rounded-lg border border-stone-300 px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-50 cursor-pointer"
                    >
                      {p.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </AppShell>
  );
}
