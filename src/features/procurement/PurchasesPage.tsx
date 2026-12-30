import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '../../components/layout/AppShell';
import { fetchProducts } from '../inventory/services/catalogService';
import type { ProductItem } from '../inventory/services/catalogService';
import { useTenant } from '../tenant/hooks/useTenant';
import {
  cancelPurchase,
  confirmFullPurchaseReceipt,
  createPurchaseDraft,
  fetchPurchases,
  fetchSuppliers,
  submitPurchase,
} from './services/procurementService';
import type { PurchaseItem, SupplierItem } from './services/procurementService';

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value);
}

interface DraftLine {
  product_id: string;
  quantity: string;
  unit_cost: string;
}

export function PurchasesPage() {
  const { storeId } = useTenant();
  const [purchases, setPurchases] = useState<PurchaseItem[]>([]);
  const [suppliers, setSuppliers] = useState<SupplierItem[]>([]);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<PurchaseItem | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [supplierId, setSupplierId] = useState('');
  const [purchaseNumber, setPurchaseNumber] = useState('');
  const [purchaseDate, setPurchaseDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [lines, setLines] = useState<DraftLine[]>([{ product_id: '', quantity: '1', unit_cost: '0' }]);
  const [submitting, setSubmitting] = useState(false);

  const reload = useCallback(async () => {
    if (!storeId) return;
    try {
      const [purs, sups, prods] = await Promise.all([
        fetchPurchases(storeId),
        fetchSuppliers(storeId),
        fetchProducts(storeId),
      ]);
      setPurchases(purs);
      setSuppliers(sups);
      setProducts(prods);
      setError(null);
    } catch {
      setError('Gagal memuat data pembelian.');
    } finally {
      setLoading(false);
    }
  }, [storeId]);

  useEffect(() => {
    if (!storeId) return;
    let active = true;
    Promise.all([fetchPurchases(storeId), fetchSuppliers(storeId), fetchProducts(storeId)])
      .then(([purs, sups, prods]) => {
        if (!active) return;
        setPurchases(purs);
        setSuppliers(sups);
        setProducts(prods);
        setError(null);
      })
      .catch(() => {
        if (!active) return;
        setError('Gagal memuat data pembelian.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [storeId]);

  const draftTotal = useMemo(() => {
    return lines.reduce((sum, l) => sum + Number(l.quantity || 0) * Number(l.unit_cost || 0), 0);
  }, [lines]);

  const handleAddLine = () => {
    setLines((prev) => [...prev, { product_id: '', quantity: '1', unit_cost: '0' }]);
  };

  const handleCreateDraft = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    if (!supplierId || !purchaseNumber.trim()) {
      setError('Pemasok dan nomor pembelian wajib diisi.');
      return;
    }
    const validItems = lines
      .filter((l) => l.product_id && Number(l.quantity) > 0)
      .map((l) => ({
        product_id: l.product_id,
        quantity: Number(l.quantity),
        unit_cost: Number(l.unit_cost),
      }));

    if (validItems.length === 0) {
      setError('Tambahkan minimal satu produk dengan kuantitas valid.');
      return;
    }

    setSubmitting(true);
    try {
      await createPurchaseDraft({
        supplierId,
        purchaseNumber,
        purchaseDate,
        items: validItems,
      });
      setShowForm(false);
      setPurchaseNumber('');
      setLines([{ product_id: '', quantity: '1', unit_cost: '0' }]);
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat draft pembelian.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAction = async (fn: () => Promise<void>) => {
    setError(null);
    try {
      await fn();
      setSelected(null);
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memproses status pembelian.');
    }
  };

  return (
    <AppShell>
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-albany-green">Pengadaan & Pembelian</h2>
          <div className="flex gap-2">
            <Link to="/suppliers" className="rounded-xl border border-albany-green px-3 py-1.5 text-xs font-semibold text-albany-green">
              Pemasok
            </Link>
            <button
              type="button"
              onClick={() => setShowForm((v) => !v)}
              className="rounded-xl bg-albany-green px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
            >
              + Buat Pembelian
            </button>
          </div>
        </div>

        {error ? (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        ) : null}

        {showForm ? (
          <section className="rounded-2xl bg-white p-4 border border-stone-200 shadow-xs text-sm space-y-3">
            <h3 className="font-semibold text-albany-green">Buat Draft Pembelian</h3>
            <form onSubmit={handleCreateDraft} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <select
                  value={supplierId}
                  onChange={(e) => setSupplierId(e.target.value)}
                  className="rounded-xl border border-stone-300 px-3 py-2 bg-white"
                >
                  <option value="">Pilih Pemasok *</option>
                  {suppliers.filter((s) => s.is_active).map((s) => (
                    <option key={s.id} value={s.id}>{s.supplier_name}</option>
                  ))}
                </select>
                <input
                  type="text"
                  value={purchaseNumber}
                  onChange={(e) => setPurchaseNumber(e.target.value)}
                  placeholder="No. Pembelian (mis. PO-001) *"
                  className="rounded-xl border border-stone-300 px-3 py-2"
                />
                <input
                  type="date"
                  value={purchaseDate}
                  onChange={(e) => setPurchaseDate(e.target.value)}
                  className="rounded-xl border border-stone-300 px-3 py-2"
                />
              </div>

              <div className="space-y-2">
                {lines.map((line, idx) => (
                  <div key={idx} className="grid grid-cols-1 sm:grid-cols-4 gap-2">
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
                        <option key={p.id} value={p.id}>{p.product_name}</option>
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
                      placeholder="Qty"
                      className="rounded-xl border border-stone-300 px-3 py-2"
                    />
                    <input
                      type="number"
                      min="0"
                      value={line.unit_cost}
                      onChange={(e) =>
                        setLines((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, unit_cost: e.target.value } : item))
                        )
                      }
                      placeholder="Harga Beli"
                      className="rounded-xl border border-stone-300 px-3 py-2"
                    />
                  </div>
                ))}
                <button type="button" onClick={handleAddLine} className="text-xs font-semibold text-albany-green underline cursor-pointer">
                  + Tambah Baris Produk
                </button>
              </div>

              <p className="font-semibold text-albany-green">Estimasi Total: {formatCurrency(draftTotal)}</p>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-albany-green px-4 py-2 font-semibold text-white disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Menyimpan...' : 'Simpan Draft'}
              </button>
            </form>
          </section>
        ) : null}

        {selected ? (
          <section className="rounded-2xl bg-white p-4 border border-albany-gold shadow-xs text-sm space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-albany-green">{selected.purchase_number}</h3>
              <button type="button" onClick={() => setSelected(null)} className="text-xs underline cursor-pointer">Tutup</button>
            </div>
            <p className="text-xs text-stone-600">
              Pemasok: {selected.supplier_name ?? '-'} • Tanggal: {selected.purchase_date} • Status: <strong>{selected.status}</strong>
            </p>
            <ul className="divide-y divide-stone-100 text-xs">
              {selected.items.map((it) => (
                <li key={it.id} className="py-1.5 flex justify-between">
                  <span>{it.product_name_snapshot} ({it.quantity} {it.unit_snapshot})</span>
                  <span>{formatCurrency(it.subtotal)}</span>
                </li>
              ))}
            </ul>
            <p className="font-bold text-albany-green">Total: {formatCurrency(selected.total_amount)}</p>
            <div className="flex flex-wrap gap-2">
              {selected.status === 'draft' ? (
                <button type="button" onClick={() => void handleAction(() => submitPurchase(selected.id))} className="rounded-xl bg-albany-green px-3 py-1.5 text-xs font-semibold text-white cursor-pointer">
                  Submit Pembelian
                </button>
              ) : null}
              {selected.status === 'awaiting_receipt' ? (
                <button type="button" onClick={() => void handleAction(() => confirmFullPurchaseReceipt(selected.id))} className="rounded-xl bg-albany-green px-3 py-1.5 text-xs font-semibold text-white cursor-pointer">
                  Konfirmasi Penerimaan Penuh
                </button>
              ) : null}
              {(selected.status === 'draft' || selected.status === 'awaiting_receipt') ? (
                <button type="button" onClick={() => void handleAction(() => cancelPurchase(selected.id))} className="rounded-xl border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 cursor-pointer">
                  Batalkan
                </button>
              ) : null}
            </div>
          </section>
        ) : null}

        <section className="rounded-2xl bg-white p-4 border border-stone-200 shadow-xs">
          {loading ? (
            <p className="text-sm text-stone-500">Memuat pembelian...</p>
          ) : purchases.length === 0 ? (
            <p className="text-sm text-stone-500">Belum ada transaksi pembelian.</p>
          ) : (
            <ul className="divide-y divide-stone-100 text-sm">
              {purchases.map((p) => (
                <li key={p.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-stone-800 truncate">{p.purchase_number}</p>
                    <p className="text-xs text-stone-500">
                      {p.supplier_name ?? '-'} • {formatCurrency(p.total_amount)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="rounded-full bg-albany-cream px-2.5 py-0.5 text-xs font-medium text-albany-green">
                      {p.status}
                    </span>
                    <button type="button" onClick={() => setSelected(p)} className="rounded-lg border border-stone-300 px-2.5 py-1 text-xs cursor-pointer">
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
