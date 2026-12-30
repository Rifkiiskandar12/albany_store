import { useEffect, useState } from 'react';
import { useTenant } from '../../tenant/hooks/useTenant';
import { fetchDeliveryDashboard } from '../services/dashboardService';
import type { DeliveryDashboardData } from '../services/dashboardService';

export function DeliveryDashboard() {
  const { storeId, memberId } = useTenant();
  const [data, setData] = useState<DeliveryDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!storeId || !memberId) return;
    let active = true;

    fetchDeliveryDashboard(storeId, memberId)
      .then((res) => {
        if (!active) return;
        setData(res);
        setError(null);
      })
      .catch(() => {
        if (!active) return;
        setError('Gagal memuat tugas pengiriman.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [storeId, memberId]);

  if (!storeId || !memberId) {
    return <p className="text-sm text-stone-600">Data penugasan toko belum tersedia.</p>;
  }

  if (loading) {
    return <p className="text-sm text-stone-600">Memuat tugas pengiriman...</p>;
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
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="rounded-2xl bg-white p-4 border border-stone-200 shadow-xs">
          <p className="text-xs text-stone-500">Total Penugasan</p>
          <p className="mt-1 text-xl font-bold text-albany-green">{data?.totalAssigned ?? 0}</p>
        </div>
        <div className="rounded-2xl bg-white p-4 border border-stone-200 shadow-xs">
          <p className="text-xs text-stone-500">Tugas Aktif</p>
          <p className="mt-1 text-xl font-bold text-albany-green">{data?.activeCount ?? 0}</p>
        </div>
      </section>

      <section className="rounded-2xl bg-white p-4 border border-stone-200 shadow-xs">
        <h2 className="text-sm font-semibold text-albany-green mb-3">Pengiriman Ditugaskan</h2>
        {!data || data.deliveries.length === 0 ? (
          <p className="text-xs text-stone-500">Belum ada pengiriman yang ditugaskan.</p>
        ) : (
          <ul className="divide-y divide-stone-100 text-sm">
            {data.deliveries.map((item) => (
              <li key={item.id} className="py-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-medium text-stone-800 truncate">
                    {item.order_number ?? item.order_id}
                  </p>
                  <p className="text-xs text-stone-500 truncate">
                    {item.customer_name || 'Pelanggan'}
                  </p>
                </div>
                <span className="rounded-full bg-albany-cream px-2.5 py-0.5 text-xs font-medium text-albany-green">
                  {item.delivery_status}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
