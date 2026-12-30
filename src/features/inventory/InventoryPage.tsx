import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '../../components/layout/AppShell';
import { fetchProducts } from '../inventory/services/catalogService';
import type { ProductItem } from '../inventory/services/catalogService';
import { fetchStockMovements } from '../procurement/services/procurementService';
import type { StockMovementItem } from '../procurement/services/procurementService';
import { useTenant } from '../tenant/hooks/useTenant';

export function InventoryPage() {
  const { storeId } = useTenant();
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [movements, setMovements] = useState<StockMovementItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [movementType, setMovementType] = useState('all');

  useEffect(() => {
    if (!storeId) return;
    let active = true;
    Promise.all([fetchProducts(storeId), fetchStockMovements(storeId)])
      .then(([prods, movs]) => {
        if (!active) return;
        setProducts(prods);
        setMovements(movs);
        setError(null);
      })
      .catch(() => {
        if (!active) return;
        setError('Gagal memuat data inventaris.');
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
    if (!q) return products;
    return products.filter((p) => p.product_name.toLowerCase().includes(q));
  }, [products, search]);

  const filteredMovements = useMemo(() => {
    return movements.filter((m) => {
      if (movementType !== 'all' && m.movement_type !== movementType) return false;
      const q = search.trim().toLowerCase();
      if (q && !(m.product_name ?? '').toLowerCase().includes(q)) return false;
      return true;
    });
  }, [movements, movementType, search]);

  return (
    <AppShell>
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-albany-green">Ringkasan Stok & Riwayat</h2>
          <div className="flex gap-2 text-xs font-semibold">
            <Link to="/products" className="rounded-xl border border-albany-green px-3 py-1.5 text-albany-green">
              Produk
            </Link>
            <Link to="/purchases" className="rounded-xl border border-albany-green px-3 py-1.5 text-albany-green">
              Pembelian
            </Link>
          </div>
        </div>

        {error ? (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        ) : null}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama produk..."
            className="rounded-xl border border-stone-300 bg-white px-3 py-2 focus:border-albany-green focus:outline-none"
          />
          <select
            value={movementType}
            onChange={(e) => setMovementType(e.target.value)}
            className="rounded-xl border border-stone-300 bg-white px-3 py-2 focus:border-albany-green focus:outline-none"
          >
            <option value="all">Semua Jenis Pergerakan</option>
            <option value="opening">Opening</option>
            <option value="purchase_in">Purchase In</option>
            <option value="sale_out">Sale Out</option>
            <option value="adjustment">Adjustment</option>
            <option value="return_in">Return In</option>
          </select>
        </div>

        <section className="rounded-2xl bg-white p-4 border border-stone-200 shadow-xs">
          <h3 className="text-sm font-semibold text-albany-green mb-3">Stok Produk</h3>
          {loading ? (
            <p className="text-sm text-stone-500">Memuat stok...</p>
          ) : filteredProducts.length === 0 ? (
            <p className="text-sm text-stone-500">Belum ada data produk.</p>
          ) : (
            <ul className="divide-y divide-stone-100 text-sm">
              {filteredProducts.map((p) => (
                <li key={p.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <span className="font-medium text-stone-800">{p.product_name}</span>
                  <span className="text-xs text-stone-600">
                    Fisik: <strong>{p.stock_on_hand}</strong> • Reserved: <strong>{p.reserved_stock}</strong> • Tersedia: <strong className="text-albany-green">{p.available_stock}</strong>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl bg-white p-4 border border-stone-200 shadow-xs">
          <h3 className="text-sm font-semibold text-albany-green mb-3">Riwayat Pergerakan Stok</h3>
          {loading ? (
            <p className="text-sm text-stone-500">Memuat riwayat...</p>
          ) : filteredMovements.length === 0 ? (
            <p className="text-sm text-stone-500">Belum ada pergerakan stok.</p>
          ) : (
            <ul className="divide-y divide-stone-100 text-sm">
              {filteredMovements.map((m) => (
                <li key={m.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-medium text-stone-800 truncate">{m.product_name ?? m.product_id}</p>
                    <p className="text-xs text-stone-500">
                      {m.movement_type} • {m.source_type} ({m.stock_before} → {m.stock_after})
                    </p>
                  </div>
                  <span className="text-xs font-bold text-albany-green shrink-0">
                    {m.quantity_delta > 0 ? `+${m.quantity_delta}` : m.quantity_delta}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </AppShell>
  );
}
