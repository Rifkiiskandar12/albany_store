import { useEffect, useState } from 'react';
import { useTenant } from '../../tenant/hooks/useTenant';
import { fetchOwnerDashboard } from '../services/dashboardService';
import type { OwnerDashboardData } from '../services/dashboardService';

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value);
}

export function OwnerDashboard() {
  const { storeId } = useTenant();
  const [data, setData] = useState<OwnerDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!storeId) return;
    let active = true;

    fetchOwnerDashboard(storeId)
      .then((res) => {
        if (!active) return;
        setData(res);
        setError(null);
      })
      .catch(() => {
        if (!active) return;
        setError('Gagal memuat ringkasan dashboard Owner.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [storeId]);

  if (!storeId) {
    return <p className="text-sm text-stone-600">Data toko belum tersedia.</p>;
  }

  if (loading) {
    return <p className="text-sm text-stone-600">Memuat ringkasan toko...</p>;
  }

  if (error) {
    return (
      <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl bg-white p-4 border border-stone-200 shadow-xs">
          <p className="text-xs text-stone-500">Total Penjualan</p>
          <p className="mt-1 text-xl font-bold text-albany-green">
            {formatCurrency(data?.salesTotalAmount ?? 0)}
          </p>
          <p className="mt-1 text-xs text-stone-500">{data?.salesCount ?? 0} transaksi</p>
        </div>

        <div className="rounded-2xl bg-white p-4 border border-stone-200 shadow-xs">
          <p className="text-xs text-stone-500">Produk Stok Menipis</p>
          <p className="mt-1 text-xl font-bold text-albany-green">
            {data?.lowStockProducts.length ?? 0}
          </p>
          <p className="mt-1 text-xs text-stone-500">Stok fisik &le; minimum</p>
        </div>

        <div className="rounded-2xl bg-white p-4 border border-stone-200 shadow-xs">
          <p className="text-xs text-stone-500">Pesanan Aktif</p>
          <p className="mt-1 text-xl font-bold text-albany-green">
            {data?.activeOrders.length ?? 0}
          </p>
          <p className="mt-1 text-xs text-stone-500">Menunggu proses/serah terima</p>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-white p-4 border border-stone-200 shadow-xs">
          <h2 className="text-sm font-semibold text-albany-green mb-3">Produk Stok Menipis</h2>
          {!data || data.lowStockProducts.length === 0 ? (
            <p className="text-xs text-stone-500">Belum ada produk dengan stok menipis.</p>
          ) : (
            <ul className="divide-y divide-stone-100 text-sm">
              {data.lowStockProducts.map((item) => (
                <li key={item.id} className="py-2 flex items-center justify-between gap-2">
                  <span className="font-medium text-stone-800 truncate">{item.product_name}</span>
                  <span className="text-xs font-semibold text-amber-700 shrink-0">
                    {item.stock_on_hand} / min {item.minimum_stock}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-2xl bg-white p-4 border border-stone-200 shadow-xs">
          <h2 className="text-sm font-semibold text-albany-green mb-3">Pesanan Aktif</h2>
          {!data || data.activeOrders.length === 0 ? (
            <p className="text-xs text-stone-500">Belum ada pesanan aktif.</p>
          ) : (
            <ul className="divide-y divide-stone-100 text-sm">
              {data.activeOrders.map((order) => (
                <li key={order.id} className="py-2 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-medium text-stone-800 truncate">{order.order_number}</p>
                    <p className="text-xs text-stone-500 uppercase">{order.channel}</p>
                  </div>
                  <span className="rounded-full bg-albany-cream px-2.5 py-0.5 text-xs font-medium text-albany-green">
                    {order.order_status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
