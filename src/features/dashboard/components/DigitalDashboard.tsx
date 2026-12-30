import { useEffect, useState } from 'react';
import { useTenant } from '../../tenant/hooks/useTenant';
import { fetchDigitalDashboard } from '../services/dashboardService';
import type { DigitalDashboardData } from '../services/dashboardService';

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value);
}

export function DigitalDashboard() {
  const { storeId } = useTenant();
  const [data, setData] = useState<DigitalDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!storeId) return;
    let active = true;

    fetchDigitalDashboard(storeId)
      .then((res) => {
        if (!active) return;
        setData(res);
        setError(null);
      })
      .catch(() => {
        if (!active) return;
        setError('Gagal memuat ringkasan transaksi digital.');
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
    return <p className="text-sm text-stone-600">Memuat ringkasan layanan digital...</p>;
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
          <p className="text-xs text-stone-500">Transaksi Terbaru (Maks. 10)</p>
          <p className="mt-1 text-xl font-bold text-albany-green">{data?.totalCount ?? 0}</p>
        </div>
        <div className="rounded-2xl bg-white p-4 border border-stone-200 shadow-xs">
          <p className="text-xs text-stone-500">Total Transaksi Berhasil</p>
          <p className="mt-1 text-xl font-bold text-albany-green">{data?.successCount ?? 0}</p>
        </div>
      </section>

      <section className="rounded-2xl bg-white p-4 border border-stone-200 shadow-xs">
        <h2 className="text-sm font-semibold text-albany-green mb-3">Riwayat Layanan Terbaru</h2>
        {!data || data.recentTransactions.length === 0 ? (
          <p className="text-xs text-stone-500">Belum ada transaksi layanan digital.</p>
        ) : (
          <ul className="divide-y divide-stone-100 text-sm">
            {data.recentTransactions.map((tx) => (
              <li key={tx.id} className="py-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-medium text-stone-800 truncate">
                    {tx.service_type} {tx.provider_name ? `(${tx.provider_name})` : ''}
                  </p>
                  <p className="text-xs text-stone-500">{formatCurrency(tx.customer_total)}</p>
                </div>
                <span className="rounded-full bg-albany-cream px-2.5 py-0.5 text-xs font-medium text-albany-green">
                  {tx.status}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
