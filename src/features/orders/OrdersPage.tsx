import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { AppShell } from '../../components/layout/AppShell';
import { fetchProducts } from '../inventory/services/catalogService';
import type { ProductItem } from '../inventory/services/catalogService';
import { fetchStoreMembers } from '../team/services/teamService';
import type { StoreMemberItem } from '../team/services/teamService';
import { useTenant } from '../tenant/hooks/useTenant';
import {
  assignOrderDelivery,
  cancelOrder,
  confirmOrderWithReservation,
  createOrder,
  fetchOrders,
  handoverOrder,
  setOrderPreparationStatus,
} from './services/ordersService';
import type { OrderChannel, OrderRecord } from './services/ordersService';

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value);
}

interface OrderCartLine {
  product_id: string;
  quantity: string;
}

export function OrdersPage() {
  const { storeId } = useTenant();
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [deliveryMembers, setDeliveryMembers] = useState<StoreMemberItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<OrderRecord | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [channel, setChannel] = useState<OrderChannel>('whatsapp');
  const [customerName, setCustomerName] = useState('');
  const [customerContact, setCustomerContact] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [lines, setLines] = useState<OrderCartLine[]>([{ product_id: '', quantity: '1' }]);
  const [submitting, setSubmitting] = useState(false);
  const [assignMemberId, setAssignMemberId] = useState('');

  const reload = useCallback(async () => {
    if (!storeId) return;
    try {
      const [ords, prods, mems] = await Promise.all([
        fetchOrders(storeId),
        fetchProducts(storeId),
        fetchStoreMembers(storeId),
      ]);
      setOrders(ords);
      setProducts(prods);
      setDeliveryMembers(mems.filter((m) => m.role === 'delivery_operator' && m.status === 'active'));
      setError(null);
    } catch {
      setError('Gagal memuat data pesanan.');
    } finally {
      setLoading(false);
    }
  }, [storeId]);

  useEffect(() => {
    if (!storeId) return;
    let active = true;
    Promise.all([fetchOrders(storeId), fetchProducts(storeId), fetchStoreMembers(storeId)])
      .then(([ords, prods, mems]) => {
        if (!active) return;
        setOrders(ords);
        setProducts(prods);
        setDeliveryMembers(mems.filter((m) => m.role === 'delivery_operator' && m.status === 'active'));
        setError(null);
      })
      .catch(() => {
        if (!active) return;
        setError('Gagal memuat data pesanan.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [storeId]);

  const productMap = useMemo(() => {
    const m = new Map<string, ProductItem>();
    for (const p of products) m.set(p.id, p);
    return m;
  }, [products]);

  const draftTotal = useMemo(() => {
    return lines.reduce((sum, l) => {
      const p = productMap.get(l.product_id);
      return sum + (p ? p.selling_price * Number(l.quantity || 0) : 0);
    }, 0);
  }, [lines, productMap]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return orders;
    return orders.filter(
      (o) =>
        o.order_number.toLowerCase().includes(q) ||
        (o.customer_name ?? '').toLowerCase().includes(q)
    );
  }, [orders, search]);

  const handleCreate = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const validItems = lines
      .filter((l) => l.product_id && Number(l.quantity) > 0)
      .map((l) => ({ product_id: l.product_id, quantity: Number(l.quantity) }));

    if (validItems.length === 0) {
      setError('Pilih minimal satu produk.');
      return;
    }

    setSubmitting(true);
    try {
      await createOrder({
        channel,
        items: validItems,
        customerName,
        customerContact,
        deliveryAddress,
      });
      setShowForm(false);
      setCustomerName('');
      setCustomerContact('');
      setDeliveryAddress('');
      setLines([{ product_id: '', quantity: '1' }]);
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat pesanan.');
    } finally {
      setSubmitting(false);
    }
  };

  const runAction = async (fn: () => Promise<void>) => {
    setError(null);
    try {
      await fn();
      setSelected(null);
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memproses pesanan.');
    }
  };

  return (
    <AppShell>
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-albany-green">Pesanan & Handover</h2>
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="rounded-xl bg-albany-green px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
          >
            + Input Pesanan
          </button>
        </div>

        {error ? (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        ) : null}

        {showForm ? (
          <section className="rounded-2xl bg-white p-4 border border-stone-200 shadow-xs text-sm space-y-3">
            <h3 className="font-semibold text-albany-green">Input Pesanan Manual</h3>
            <form onSubmit={handleCreate} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select
                  value={channel}
                  onChange={(e) => setChannel(e.target.value as OrderChannel)}
                  className="rounded-xl border border-stone-300 px-3 py-2 bg-white"
                >
                  <option value="whatsapp">WhatsApp</option>
                  <option value="shopee">Shopee</option>
                </select>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Nama pelanggan"
                  className="rounded-xl border border-stone-300 px-3 py-2"
                />
                <input
                  type="text"
                  value={customerContact}
                  onChange={(e) => setCustomerContact(e.target.value)}
                  placeholder="Kontak pelanggan"
                  className="rounded-xl border border-stone-300 px-3 py-2"
                />
                <input
                  type="text"
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder="Alamat pengiriman"
                  className="rounded-xl border border-stone-300 px-3 py-2"
                />
              </div>

              {lines.map((line, idx) => (
                <div key={idx} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <select
                    value={line.product_id}
                    onChange={(e) =>
                      setLines((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, product_id: e.target.value } : item))
                      )
                    }
                    className="sm:col-span-2 rounded-xl border border-stone-300 px-3 py-2 bg-white"
                  >
                    <option value="">Pilih Produk</option>
                    {products.filter((p) => p.is_active).map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.product_name} ({formatCurrency(p.selling_price)} • Stok: {p.available_stock})
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min="1"
                    value={line.quantity}
                    onChange={(e) =>
                      setLines((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, quantity: e.target.value } : item))
                      )
                    }
                    className="rounded-xl border border-stone-300 px-3 py-2"
                  />
                </div>
              ))}

              <button
                type="button"
                onClick={() => setLines((prev) => [...prev, { product_id: '', quantity: '1' }])}
                className="text-xs font-semibold text-albany-green underline cursor-pointer"
              >
                + Tambah Produk
              </button>

              <div className="flex items-center justify-between pt-2">
                <p className="font-bold text-albany-green">Estimasi Total: {formatCurrency(draftTotal)}</p>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-albany-green px-4 py-2 font-semibold text-white disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? 'Menyimpan...' : 'Simpan Pesanan'}
                </button>
              </div>
            </form>
          </section>
        ) : null}

        {selected ? (
          <section className="rounded-2xl bg-white p-4 border border-albany-gold shadow-xs text-sm space-y-3">
            <div className="flex justify-between">
              <h3 className="font-bold text-albany-green">{selected.order_number}</h3>
              <button type="button" onClick={() => setSelected(null)} className="text-xs underline cursor-pointer">
                Tutup
              </button>
            </div>
            <p className="text-xs text-stone-600">
              Kanal: {selected.channel} • Status: <strong>{selected.order_status}</strong> • Delivery: {selected.delivery_status ?? 'not_assigned'}
            </p>
            <ul className="divide-y divide-stone-100 text-xs">
              {selected.items.map((it) => (
                <li key={it.id} className="py-1 flex justify-between">
                  <span>{it.product_name_snapshot} x {it.quantity} {it.unit_snapshot}</span>
                  <span>{formatCurrency(it.subtotal)}</span>
                </li>
              ))}
            </ul>
            <p className="font-bold text-albany-green">Total: {formatCurrency(selected.total_amount)}</p>

            <div className="flex flex-wrap gap-2">
              {selected.order_status === 'recorded' ? (
                <button type="button" onClick={() => void runAction(() => confirmOrderWithReservation(selected.id))} className="rounded-xl bg-albany-green px-3 py-1.5 text-xs font-semibold text-white cursor-pointer">
                  Konfirmasi & Reservasi Stok
                </button>
              ) : null}
              {selected.order_status === 'confirmed' ? (
                <button type="button" onClick={() => void runAction(() => setOrderPreparationStatus(selected.id, 'preparing'))} className="rounded-xl bg-albany-green px-3 py-1.5 text-xs font-semibold text-white cursor-pointer">
                  Mulai Siapkan
                </button>
              ) : null}
              {selected.order_status === 'preparing' ? (
                <button type="button" onClick={() => void runAction(() => setOrderPreparationStatus(selected.id, 'ready_for_handover'))} className="rounded-xl bg-albany-green px-3 py-1.5 text-xs font-semibold text-white cursor-pointer">
                  Siap Serah Terima
                </button>
              ) : null}
              {selected.order_status === 'ready_for_handover' ? (
                <button type="button" onClick={() => void runAction(() => handoverOrder(selected.id))} className="rounded-xl bg-albany-green px-3 py-1.5 text-xs font-semibold text-white cursor-pointer">
                  Handover (Finalisasi Sale)
                </button>
              ) : null}
              {['recorded', 'confirmed', 'preparing', 'ready_for_handover'].includes(selected.order_status) ? (
                <button type="button" onClick={() => void runAction(() => cancelOrder(selected.id))} className="rounded-xl border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 cursor-pointer">
                  Batalkan
                </button>
              ) : null}
            </div>

            {selected.channel === 'whatsapp' && deliveryMembers.length > 0 && !['handed_over', 'cancelled'].includes(selected.order_status) ? (
              <div className="pt-2 border-t border-stone-100 flex flex-wrap items-center gap-2">
                <select
                  value={assignMemberId}
                  onChange={(e) => setAssignMemberId(e.target.value)}
                  className="rounded-xl border border-stone-300 px-3 py-1.5 text-xs bg-white"
                >
                  <option value="">Pilih Delivery Operator</option>
                  {deliveryMembers.map((m) => (
                    <option key={m.id} value={m.id}>{m.user_id}</option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={!assignMemberId}
                  onClick={() =>
                    void runAction(() =>
                      assignOrderDelivery({
                        orderId: selected.id,
                        deliveryType: 'store_delivery',
                        assignedMemberId: assignMemberId,
                      })
                    )
                  }
                  className="rounded-xl border border-albany-green px-3 py-1.5 text-xs font-semibold text-albany-green disabled:opacity-50 cursor-pointer"
                >
                  Tugaskan Kurir
                </button>
              </div>
            ) : null}
          </section>
        ) : null}

        <section className="rounded-2xl bg-white p-4 border border-stone-200 shadow-xs space-y-3">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nomor pesanan atau nama pelanggan..."
            className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:border-albany-green focus:outline-none"
          />
          {loading ? (
            <p className="text-sm text-stone-500">Memuat pesanan...</p>
          ) : filteredOrders.length === 0 ? (
            <p className="text-sm text-stone-500">Belum ada pesanan.</p>
          ) : (
            <ul className="divide-y divide-stone-100 text-sm">
              {filteredOrders.map((o) => (
                <li key={o.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-stone-800 truncate">{o.order_number}</p>
                    <p className="text-xs text-stone-500">
                      {o.channel} • {o.customer_name ?? 'Pelanggan'} • {formatCurrency(o.total_amount)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="rounded-full bg-albany-cream px-2.5 py-0.5 text-xs font-medium text-albany-green">
                      {o.order_status}
                    </span>
                    <button type="button" onClick={() => setSelected(o)} className="rounded-lg border border-stone-300 px-2.5 py-1 text-xs cursor-pointer">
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
