import { useCallback, useEffect, useState } from 'react';
import { AppShell } from '../../components/layout/AppShell';
import { useTenant } from '../tenant/hooks/useTenant';
import {
  fetchDeliveries,
  fetchDeliveryOrderItems,
  updateMyDeliveryStatus,
} from './services/deliveryService';
import type { DeliveryOrderItemSummary, DeliveryRecord } from './services/deliveryService';

export function DeliveryPage() {
  const { storeId, role, memberId } = useTenant();
  const [deliveries, setDeliveries] = useState<DeliveryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<DeliveryRecord | null>(null);
  const [orderItems, setOrderItems] = useState<DeliveryOrderItemSummary[]>([]);

  const reload = useCallback(async () => {
    if (!storeId || !role || !memberId) return;
    try {
      const data = await fetchDeliveries(storeId, role, memberId);
      setDeliveries(data);
      setError(null);
    } catch {
      setError('Gagal memuat daftar pengiriman.');
    } finally {
      setLoading(false);
    }
  }, [storeId, role, memberId]);

  useEffect(() => {
    if (!storeId || !role || !memberId) return;
    let active = true;
    fetchDeliveries(storeId, role, memberId)
      .then((data) => {
        if (!active) return;
        setDeliveries(data);
        setError(null);
      })
      .catch(() => {
        if (!active) return;
        setError('Gagal memuat daftar pengiriman.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [storeId, role, memberId]);

  const handleSelect = async (d: DeliveryRecord) => {
    setSelected(d);
    setOrderItems([]);
    try {
      const items = await fetchDeliveryOrderItems(d.order_id);
      setOrderItems(items);
    } catch {
      setError('Gagal memuat item pesanan.');
    }
  };

  const handleUpdateStatus = async (
    orderId: string,
    targetStatus: 'handed_over' | 'delivered' | 'issue'
  ) => {
    setError(null);
    try {
      await updateMyDeliveryStatus(orderId, targetStatus);
      setSelected(null);
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memperbarui status pengiriman.');
    }
  };

  return (
    <AppShell>
      <div className="space-y-5">
        <h2 className="text-lg font-bold text-albany-green">Manajemen Pengiriman</h2>

        {error ? (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        ) : null}

        {selected ? (
          <section className="rounded-2xl bg-white p-4 border border-albany-gold shadow-xs text-sm space-y-3">
            <div className="flex justify-between">
              <h3 className="font-bold text-albany-green">
                Pesanan {selected.order_number ?? selected.order_id}
              </h3>
              <button type="button" onClick={() => setSelected(null)} className="text-xs underline cursor-pointer">
                Tutup
              </button>
            </div>
            <div className="text-xs text-stone-600 space-y-1">
              <p>Pelanggan: {selected.customer_name ?? '-'}</p>
              <p>Kontak: {selected.customer_contact ?? '-'}</p>
              <p>Alamat: {selected.delivery_address ?? '-'}</p>
              <p>Status: <strong>{selected.delivery_status}</strong></p>
            </div>
            {orderItems.length > 0 ? (
              <ul className="divide-y divide-stone-100 text-xs">
                {orderItems.map((it) => (
                  <li key={it.order_item_id} className="py-1 flex justify-between">
                    <span>{it.product_name}</span>
                    <span>{it.quantity} {it.unit_name}</span>
                  </li>
                ))}
              </ul>
            ) : null}
            {role === 'delivery_operator' ? (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void handleUpdateStatus(selected.order_id, 'handed_over')}
                  className="rounded-xl border border-albany-green px-3 py-1.5 text-xs font-semibold text-albany-green cursor-pointer"
                >
                  Tandai Handed Over
                </button>
                <button
                  type="button"
                  onClick={() => void handleUpdateStatus(selected.order_id, 'delivered')}
                  className="rounded-xl bg-albany-green px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                >
                  Tandai Delivered
                </button>
                <button
                  type="button"
                  onClick={() => void handleUpdateStatus(selected.order_id, 'issue')}
                  className="rounded-xl border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 cursor-pointer"
                >
                  Laporkan Kendala
                </button>
              </div>
            ) : null}
          </section>
        ) : null}

        <section className="rounded-2xl bg-white p-4 border border-stone-200 shadow-xs">
          {loading ? (
            <p className="text-sm text-stone-500">Memuat pengiriman...</p>
          ) : deliveries.length === 0 ? (
            <p className="text-sm text-stone-500">Belum ada tugas pengiriman.</p>
          ) : (
            <ul className="divide-y divide-stone-100 text-sm">
              {deliveries.map((d) => (
                <li key={d.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-stone-800 truncate">
                      {d.order_number ?? d.order_id}
                    </p>
                    <p className="text-xs text-stone-500 truncate">
                      {d.customer_name ?? 'Pelanggan'} • {d.delivery_type}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="rounded-full bg-albany-cream px-2.5 py-0.5 text-xs font-medium text-albany-green">
                      {d.delivery_status}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleSelect(d)}
                      className="rounded-lg border border-stone-300 px-2.5 py-1 text-xs cursor-pointer"
                    >
                      Detail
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
