import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '../../components/layout/AppShell';
import { useTenant } from '../tenant/hooks/useTenant';
import {
  createSupplier,
  fetchSuppliers,
  setSupplierActive,
  updateSupplier,
} from './services/procurementService';
import type { SupplierItem } from './services/procurementService';

export function SuppliersPage() {
  const { storeId } = useTenant();
  const [suppliers, setSuppliers] = useState<SupplierItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<SupplierItem | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const reload = useCallback(async () => {
    if (!storeId) return;
    try {
      const data = await fetchSuppliers(storeId);
      setSuppliers(data);
      setError(null);
    } catch {
      setError('Gagal memuat daftar pemasok.');
    } finally {
      setLoading(false);
    }
  }, [storeId]);

  useEffect(() => {
    if (!storeId) return;
    let active = true;
    fetchSuppliers(storeId)
      .then((data) => {
        if (!active) return;
        setSuppliers(data);
        setError(null);
      })
      .catch(() => {
        if (!active) return;
        setError('Gagal memuat daftar pemasok.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [storeId]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return suppliers;
    return suppliers.filter(
      (s) =>
        s.supplier_name.toLowerCase().includes(q) ||
        (s.phone ?? '').toLowerCase().includes(q)
    );
  }, [suppliers, search]);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setPhone('');
    setAddress('');
    setNotes('');
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError('Nama pemasok wajib diisi.');
      return;
    }
    setSubmitting(true);
    try {
      if (editingId) {
        await updateSupplier({ supplierId: editingId, supplierName: name, phone, address, notes });
      } else {
        await createSupplier({ supplierName: name, phone, address, notes });
      }
      resetForm();
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan pemasok.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (s: SupplierItem) => {
    setEditingId(s.id);
    setName(s.supplier_name);
    setPhone(s.phone ?? '');
    setAddress(s.address ?? '');
    setNotes(s.notes ?? '');
  };

  const handleToggle = async (s: SupplierItem) => {
    setError(null);
    try {
      await setSupplierActive(s.id, !s.is_active);
      await reload();
    } catch {
      setError('Gagal mengubah status pemasok.');
    }
  };

  return (
    <AppShell>
      <div className="space-y-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-albany-green">Manajemen Pemasok</h2>
          <Link to="/purchases" className="text-sm font-medium text-albany-green underline">
            Ke Pembelian
          </Link>
        </div>

        <section className="rounded-2xl bg-white p-4 border border-stone-200 shadow-xs">
          <h3 className="text-sm font-semibold text-albany-green mb-3">
            {editingId ? 'Edit Pemasok' : 'Tambah Pemasok'}
          </h3>
          {error ? (
            <div role="alert" className="mb-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </div>
          ) : null}
          <form onSubmit={handleSubmit} className="space-y-3 text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nama pemasok *"
                disabled={submitting}
                className="rounded-xl border border-stone-300 px-3 py-2 focus:border-albany-green focus:outline-none"
              />
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Nomor telepon (opsional)"
                disabled={submitting}
                className="rounded-xl border border-stone-300 px-3 py-2 focus:border-albany-green focus:outline-none"
              />
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Alamat (opsional)"
                disabled={submitting}
                className="rounded-xl border border-stone-300 px-3 py-2 focus:border-albany-green focus:outline-none"
              />
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Catatan (opsional)"
                disabled={submitting}
                className="rounded-xl border border-stone-300 px-3 py-2 focus:border-albany-green focus:outline-none"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-albany-green px-4 py-2 font-semibold text-white hover:opacity-95 disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Menyimpan...' : editingId ? 'Simpan Perubahan' : 'Tambah Pemasok'}
              </button>
              {editingId ? (
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-xl border border-stone-300 px-4 py-2 font-medium text-stone-700 cursor-pointer"
                >
                  Batal
                </button>
              ) : null}
            </div>
          </form>
        </section>

        {selected ? (
          <section className="rounded-2xl bg-white p-4 border border-albany-gold shadow-xs text-sm space-y-1">
            <div className="flex justify-between">
              <h3 className="font-bold text-albany-green">{selected.supplier_name}</h3>
              <button type="button" onClick={() => setSelected(null)} className="text-xs underline cursor-pointer">
                Tutup
              </button>
            </div>
            <p className="text-xs text-stone-600">Telepon: {selected.phone ?? '-'}</p>
            <p className="text-xs text-stone-600">Alamat: {selected.address ?? '-'}</p>
            <p className="text-xs text-stone-600">Catatan: {selected.notes ?? '-'}</p>
          </section>
        ) : null}

        <section className="rounded-2xl bg-white p-4 border border-stone-200 shadow-xs space-y-3">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama atau telepon pemasok..."
            className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm focus:border-albany-green focus:outline-none"
          />
          {loading ? (
            <p className="text-sm text-stone-500">Memuat pemasok...</p>
          ) : filtered.length === 0 ? (
            <p className="text-sm text-stone-500">Belum ada pemasok.</p>
          ) : (
            <ul className="divide-y divide-stone-100 text-sm">
              {filtered.map((s) => (
                <li key={s.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-medium text-stone-800 truncate">{s.supplier_name}</p>
                    <p className="text-xs text-stone-500">{s.phone ?? '-'}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="rounded-full bg-albany-cream px-2 py-0.5 text-xs font-medium text-albany-green">
                      {s.is_active ? 'Aktif' : 'Nonaktif'}
                    </span>
                    <button type="button" onClick={() => setSelected(s)} className="rounded-lg border border-stone-300 px-2 py-1 text-xs cursor-pointer">
                      Detail
                    </button>
                    <button type="button" onClick={() => handleEdit(s)} className="rounded-lg border border-stone-300 px-2 py-1 text-xs cursor-pointer">
                      Edit
                    </button>
                    <button type="button" onClick={() => void handleToggle(s)} className="rounded-lg border border-stone-300 px-2 py-1 text-xs cursor-pointer">
                      {s.is_active ? 'Nonaktifkan' : 'Aktifkan'}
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
