import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { AppShell } from '../../components/layout/AppShell';
import { fetchProducts } from '../inventory/services/catalogService';
import type { ProductItem } from '../inventory/services/catalogService';
import { useTenant } from '../tenant/hooks/useTenant';
import { createPosSale, fetchSales } from './services/salesService';
import type { PaymentMethod, SaleRecord } from './services/salesService';

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value);
}

interface CartLine {
  product_id: string;
  quantity: string;
}

export function SalesPage() {
  const { storeId } = useTenant();
  const [sales, setSales] = useState<SaleRecord[]>([]);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [selectedSale, setSelectedSale] = useState<SaleRecord | null>(null);

  const [cart, setCart] = useState<CartLine[]>([{ product_id: '', quantity: '1' }]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [discountAmount, setDiscountAmount] = useState('0');
  const [submitting, setSubmitting] = useState(false);

  const reload = useCallback(async () => {
    if (!storeId) return;
    try {
      const [salesData, productsData] = await Promise.all([
        fetchSales(storeId),
        fetchProducts(storeId),
      ]);
      setSales(salesData);
      setProducts(productsData);
      setError(null);
    } catch {
      setError('Gagal memuat data penjualan.');
    } finally {
      setLoading(false);
    }
  }, [storeId]);

  useEffect(() => {
    if (!storeId) return;
    let active = true;
    Promise.all([fetchSales(storeId), fetchProducts(storeId)])
      .then(([salesData, productsData]) => {
        if (!active) return;
        setSales(salesData);
        setProducts(productsData);
        setError(null);
      })
      .catch(() => {
        if (!active) return;
        setError('Gagal memuat data penjualan.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [storeId]);

  const productMap = useMemo(() => {
    const map = new Map<string, ProductItem>();
    for (const p of products) map.set(p.id, p);
    return map;
  }, [products]);

  const subtotal = useMemo(() => {
    return cart.reduce((sum, line) => {
      const p = productMap.get(line.product_id);
      if (!p) return sum;
      return sum + p.selling_price * Number(line.quantity || 0);
    }, 0);
  }, [cart, productMap]);

  const total = Math.max(0, subtotal - Number(discountAmount || 0));

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    const validItems = cart
      .filter((c) => c.product_id && Number(c.quantity) > 0)
      .map((c) => ({ product_id: c.product_id, quantity: Number(c.quantity) }));

    if (validItems.length === 0) {
      setError('Pilih minimal satu produk dengan kuantitas valid.');
      return;
    }

    for (const item of validItems) {
      const p = productMap.get(item.product_id);
      if (p && item.quantity > p.available_stock) {
        setError(`Stok tersedia ${p.product_name} tidak cukup (tersedia: ${p.available_stock}).`);
        return;
      }
    }

    setSubmitting(true);
    try {
      const res = await createPosSale({
        items: validItems,
        paymentMethod,
        discountAmount: Number(discountAmount || 0),
      });
      setSuccessMsg(`Transaksi ${res.created_sale_number} berhasil disimpan.`);
      setCart([{ product_id: '', quantity: '1' }]);
      setDiscountAmount('0');
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memproses penjualan.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-5">
        <h2 className="text-lg font-bold text-albany-green">Kasir & Penjualan</h2>

        {error ? (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        ) : null}

        {successMsg ? (
          <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
            {successMsg}
          </div>
        ) : null}

        <section className="rounded-2xl bg-white p-4 border border-stone-200 shadow-xs text-sm space-y-3">
          <h3 className="font-semibold text-albany-green">Buat Penjualan Langsung (POS)</h3>
          <form onSubmit={handleSubmit} className="space-y-3">
            {cart.map((line, idx) => (
              <div key={idx} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <select
                  value={line.product_id}
                  onChange={(e) =>
                    setCart((prev) =>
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
                    setCart((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, quantity: e.target.value } : item))
                    )
                  }
                  placeholder="Qty"
                  className="rounded-xl border border-stone-300 px-3 py-2"
                />
              </div>
            ))}

            <button
              type="button"
              onClick={() => setCart((prev) => [...prev, { product_id: '', quantity: '1' }])}
              className="text-xs font-semibold text-albany-green underline cursor-pointer"
            >
              + Tambah Produk
            </button>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="rounded-xl border border-stone-300 px-3 py-2 bg-white"
              >
                <option value="cash">Tunai (Cash)</option>
                <option value="bank_transfer">Transfer Bank</option>
                <option value="qris">QRIS</option>
                <option value="e_wallet">E-Wallet</option>
              </select>
              <input
                type="number"
                min="0"
                value={discountAmount}
                onChange={(e) => setDiscountAmount(e.target.value)}
                placeholder="Diskon (opsional)"
                className="rounded-xl border border-stone-300 px-3 py-2"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <p className="font-bold text-albany-green">
                Subtotal: {formatCurrency(subtotal)} • Total: {formatCurrency(total)}
              </p>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-albany-green px-4 py-2 font-semibold text-white disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Memproses...' : 'Finalisasi Penjualan'}
              </button>
            </div>
          </form>
        </section>

        {selectedSale ? (
          <section className="rounded-2xl bg-white p-4 border border-albany-gold shadow-xs text-sm space-y-2">
            <div className="flex justify-between">
              <h3 className="font-bold text-albany-green">Nota {selectedSale.sale_number}</h3>
              <button type="button" onClick={() => setSelectedSale(null)} className="text-xs underline cursor-pointer">
                Tutup
              </button>
            </div>
            <p className="text-xs text-stone-600">Metode: {selectedSale.payment_method ?? '-'}</p>
            <ul className="divide-y divide-stone-100 text-xs">
              {selectedSale.items.map((it) => (
                <li key={it.id} className="py-1 flex justify-between">
                  <span>{it.product_name_snapshot} x {it.quantity} {it.unit_snapshot}</span>
                  <span>{formatCurrency(it.subtotal)}</span>
                </li>
              ))}
            </ul>
            <p className="font-bold text-albany-green">Total: {formatCurrency(selectedSale.total_amount)}</p>
          </section>
        ) : null}

        <section className="rounded-2xl bg-white p-4 border border-stone-200 shadow-xs">
          <h3 className="text-sm font-semibold text-albany-green mb-3">Riwayat Penjualan</h3>
          {loading ? (
            <p className="text-sm text-stone-500">Memuat penjualan...</p>
          ) : sales.length === 0 ? (
            <p className="text-sm text-stone-500">Belum ada transaksi penjualan.</p>
          ) : (
            <ul className="divide-y divide-stone-100 text-sm">
              {sales.map((s) => (
                <li key={s.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-stone-800">{s.sale_number}</p>
                    <p className="text-xs text-stone-500">
                      {formatCurrency(s.total_amount)} • {s.payment_method ?? '-'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedSale(s)}
                    className="rounded-lg border border-stone-300 px-2.5 py-1 text-xs cursor-pointer"
                  >
                    Detail
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </AppShell>
  );
}
