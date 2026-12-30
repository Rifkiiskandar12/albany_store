import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { AppShell } from '../../components/layout/AppShell';
import { fetchSales } from '../sales/services/salesService';
import type { SaleRecord } from '../sales/services/salesService';
import { useTenant } from '../tenant/hooks/useTenant';
import {
  cancelSalesReturn,
  completeSalesReturn,
  createSalesReturn,
  fetchSalesReturns,
  inspectSalesReturn,
  receiveSalesReturn,
} from './services/returnsService';
import type { SalesReturnRecord } from './services/returnsService';

export function ReturnsPage() {
  const { storeId } = useTenant();
  const [returns, setReturns] = useState<SalesReturnRecord[]>([]);
  const [sales, setSales] = useState<SaleRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<SalesReturnRecord | null>(null);

  const [saleId, setSaleId] = useState('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [inspectItems, setInspectItems] = useState<
    Record<string, { quantity_received: string; quantity_sellable: string }>
  >({});

  const reload = useCallback(async () => {
    if (!storeId) return;
    try {
      const [retData, salesData] = await Promise.all([
        fetchSalesReturns(storeId),
        fetchSales(storeId),
      ]);
      setReturns(retData);
      setSales(salesData);
      setError(null);
    } catch {
      setError('Gagal memuat data retur penjualan.');
    } finally {
      setLoading(false);
    }
  }, [storeId]);

  useEffect(() => {
    if (!storeId) return;
    let active = true;
    Promise.all([fetchSalesReturns(storeId), fetchSales(storeId)])
      .then(([retData, salesData]) => {
        if (!active) return;
        setReturns(retData);
        setSales(salesData);
        setError(null);
      })
      .catch(() => {
        if (!active) return;
        setError('Gagal memuat data retur penjualan.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [storeId]);

  const handleSelectReturn = (r: SalesReturnRecord) => {
    setSelected(r);
    const initial: Record<string, { quantity_received: string; quantity_sellable: string }> = {};
    for (const it of r.items) {
      initial[it.id] = {
        quantity_received: String(it.quantity_received || it.quantity_requested),
        quantity_sellable: String(it.quantity_sellable || 0),
      };
    }
    setInspectItems(initial);
  };

  const handleInspectSubmit = async () => {
    if (!selected) return;
    setError(null);

    const payload: {
      sale_return_item_id: string;
      quantity_received: number;
      quantity_sellable: number;
    }[] = [];

    for (const it of selected.items) {
      const entry = inspectItems[it.id];
      const received = Number(entry?.quantity_received ?? 0);
      const sellable = Number(entry?.quantity_sellable ?? 0);

      if (Number.isNaN(received) || received < 0 || received > it.quantity_requested) {
        setError('Kuantitas diterima tidak boleh negatif atau melebihi kuantitas diajukan.');
        return;
      }
      if (Number.isNaN(sellable) || sellable < 0 || sellable > received) {
        setError('Kuantitas layak jual tidak boleh negatif atau melebihi kuantitas diterima.');
        return;
      }

      payload.push({
        sale_return_item_id: it.id,
        quantity_received: received,
        quantity_sellable: sellable,
      });
    }

    await runAction(() => inspectSalesReturn(selected.id, payload));
  };

  const handleCreate = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const chosenSale = sales.find((s) => s.id === saleId);
    if (!chosenSale || !reason.trim()) {
      setError('Pilih penjualan asal dan isi alasan retur.');
      return;
    }

    const items = chosenSale.items.map((it) => ({
      sale_item_id: it.id,
      quantity_requested: it.quantity,
    }));

    setSubmitting(true);
    try {
      await createSalesReturn({ saleId, reason, items });
      setSaleId('');
      setReason('');
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat pengajuan retur.');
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
      setError(err instanceof Error ? err.message : 'Gagal memproses retur.');
    }
  };

  return (
    <AppShell>
      <div className="space-y-5">
        <h2 className="text-lg font-bold text-albany-green">Retur Penjualan</h2>

        {error ? (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        ) : null}

        <section className="rounded-2xl bg-white p-4 border border-stone-200 shadow-xs text-sm space-y-3">
          <h3 className="font-semibold text-albany-green">Ajukan Retur Penjualan</h3>
          <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select
              value={saleId}
              onChange={(e) => setSaleId(e.target.value)}
              className="rounded-xl border border-stone-300 px-3 py-2 bg-white"
            >
              <option value="">Pilih Nota Penjualan *</option>
              {sales.map((s) => (
                <option key={s.id} value={s.id}>{s.sale_number}</option>
              ))}
            </select>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Alasan retur *"
              className="rounded-xl border border-stone-300 px-3 py-2"
            />
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-albany-green px-4 py-2 font-semibold text-white disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Memproses...' : 'Buat Retur'}
            </button>
          </form>
        </section>

        {selected ? (
          <section className="rounded-2xl bg-white p-4 border border-albany-gold shadow-xs text-sm space-y-3">
            <div className="flex justify-between">
              <h3 className="font-bold text-albany-green">{selected.return_number}</h3>
              <button type="button" onClick={() => setSelected(null)} className="text-xs underline cursor-pointer">
                Tutup
              </button>
            </div>
            <p className="text-xs text-stone-600">
              Nota Asal: {selected.sale_number ?? selected.sale_id} • Status: <strong>{selected.status}</strong>
            </p>
            <p className="text-xs text-stone-600">Alasan: {selected.reason}</p>

            {selected.items.length > 0 ? (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-albany-green">Detail Item Retur</p>
                <ul className="divide-y divide-stone-100 text-xs">
                  {selected.items.map((it) => {
                    const entry = inspectItems[it.id];
                    const rec = Number(entry?.quantity_received ?? it.quantity_received);
                    const sel = Number(entry?.quantity_sellable ?? it.quantity_sellable);
                    const notSellable = Math.max(0, rec - sel);

                    return (
                      <li key={it.id} className="py-2 space-y-1.5">
                        <div className="flex justify-between">
                          <span className="font-medium text-stone-800">Item {it.sale_item_id}</span>
                          <span className="text-stone-500">Diajukan: {it.quantity_requested}</span>
                        </div>
                        {selected.status === 'received' ? (
                          <div className="grid grid-cols-3 gap-2 items-center">
                            <div>
                              <label className="block text-[11px] text-stone-500">Diterima</label>
                              <input
                                type="number"
                                min="0"
                                max={it.quantity_requested}
                                value={entry?.quantity_received ?? ''}
                                onChange={(e) =>
                                  setInspectItems((prev) => ({
                                    ...prev,
                                    [it.id]: {
                                      quantity_received: e.target.value,
                                      quantity_sellable: prev[it.id]?.quantity_sellable ?? '0',
                                    },
                                  }))
                                }
                                className="w-full rounded-lg border border-stone-300 px-2 py-1"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] text-stone-500">Layak Jual</label>
                              <input
                                type="number"
                                min="0"
                                max={rec}
                                value={entry?.quantity_sellable ?? ''}
                                onChange={(e) =>
                                  setInspectItems((prev) => ({
                                    ...prev,
                                    [it.id]: {
                                      quantity_received: prev[it.id]?.quantity_received ?? String(it.quantity_requested),
                                      quantity_sellable: e.target.value,
                                    },
                                  }))
                                }
                                className="w-full rounded-lg border border-stone-300 px-2 py-1"
                              />
                            </div>
                            <div className="text-[11px] text-stone-600 pt-3">
                              Tidak Layak: <strong>{notSellable}</strong>
                            </div>
                          </div>
                        ) : (
                          <p className="text-stone-500">
                            Diterima: {it.quantity_received} • Layak Jual: {it.quantity_sellable} • Direstock: {it.quantity_restocked}
                          </p>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : null}

            <div className="flex flex-wrap gap-2">
              {selected.status === 'requested' ? (
                <button type="button" onClick={() => void runAction(() => receiveSalesReturn(selected.id))} className="rounded-xl bg-albany-green px-3 py-1.5 text-xs font-semibold text-white cursor-pointer">
                  Terima Barang Retur
                </button>
              ) : null}
              {selected.status === 'received' ? (
                <button type="button" onClick={() => void handleInspectSubmit()} className="rounded-xl bg-albany-green px-3 py-1.5 text-xs font-semibold text-white cursor-pointer">
                  Simpan Hasil Pemeriksaan
                </button>
              ) : null}
              {selected.status === 'inspected' ? (
                <button type="button" onClick={() => void runAction(() => completeSalesReturn(selected.id))} className="rounded-xl bg-albany-green px-3 py-1.5 text-xs font-semibold text-white cursor-pointer">
                  Selesaikan Retur
                </button>
              ) : null}
              {['requested', 'received', 'inspected'].includes(selected.status) ? (
                <button type="button" onClick={() => void runAction(() => cancelSalesReturn(selected.id))} className="rounded-xl border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 cursor-pointer">
                  Batalkan Retur
                </button>
              ) : null}
            </div>
          </section>
        ) : null}

        <section className="rounded-2xl bg-white p-4 border border-stone-200 shadow-xs">
          <h3 className="text-sm font-semibold text-albany-green mb-3">Daftar Retur</h3>
          {loading ? (
            <p className="text-sm text-stone-500">Memuat retur...</p>
          ) : returns.length === 0 ? (
            <p className="text-sm text-stone-500">Belum ada data retur penjualan.</p>
          ) : (
            <ul className="divide-y divide-stone-100 text-sm">
              {returns.map((r) => (
                <li key={r.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-stone-800">{r.return_number}</p>
                    <p className="text-xs text-stone-500">{r.sale_number ?? r.sale_id} • {r.reason}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-albany-cream px-2.5 py-0.5 text-xs font-medium text-albany-green">
                      {r.status}
                    </span>
                    <button type="button" onClick={() => handleSelectReturn(r)} className="rounded-lg border border-stone-300 px-2.5 py-1 text-xs cursor-pointer">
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
