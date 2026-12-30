import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '../../components/layout/AppShell';
import { useTenant } from '../tenant/hooks/useTenant';
import {
  createCategory,
  fetchCategories,
  setCategoryActive,
  updateCategory,
} from './services/catalogService';
import type { CategoryItem } from './services/catalogService';

export function CategoriesPage() {
  const { storeId } = useTenant();
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const reload = useCallback(async () => {
    if (!storeId) return;
    setError(null);
    try {
      const data = await fetchCategories(storeId);
      setCategories(data);
    } catch {
      setError('Gagal memuat daftar kategori.');
    } finally {
      setLoading(false);
    }
  }, [storeId]);

  useEffect(() => {
    if (!storeId) return;
    let active = true;

    fetchCategories(storeId)
      .then((data) => {
        if (!active) return;
        setCategories(data);
        setError(null);
      })
      .catch(() => {
        if (!active) return;
        setError('Gagal memuat daftar kategori.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [storeId]);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setDescription('');
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!storeId) return;
    setError(null);

    if (!name.trim()) {
      setError('Nama kategori wajib diisi.');
      return;
    }

    setSubmitting(true);
    try {
      if (editingId) {
        await updateCategory(storeId, editingId, name, description);
      } else {
        await createCategory(name, description);
      }
      resetForm();
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan kategori.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (cat: CategoryItem) => {
    setEditingId(cat.id);
    setName(cat.category_name);
    setDescription(cat.description ?? '');
  };

  const handleToggleActive = async (cat: CategoryItem) => {
    if (!storeId) return;
    setError(null);
    try {
      await setCategoryActive(storeId, cat.id, !cat.is_active);
      await reload();
    } catch {
      setError('Gagal mengubah status kategori.');
    }
  };

  return (
    <AppShell>
      <div className="space-y-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-albany-green">Manajemen Kategori</h2>
          <Link to="/products" className="text-sm font-medium text-albany-green underline">
            Kembali ke Produk
          </Link>
        </div>

        <section className="rounded-2xl bg-white p-4 border border-stone-200 shadow-xs">
          <h3 className="text-sm font-semibold text-albany-green mb-3">
            {editingId ? 'Edit Kategori' : 'Tambah Kategori Baru'}
          </h3>

          {error ? (
            <div role="alert" className="mb-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nama kategori"
                disabled={submitting}
                className="rounded-xl border border-stone-300 px-3 py-2 text-sm focus:border-albany-green focus:outline-none"
              />
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Deskripsi (opsional)"
                disabled={submitting}
                className="rounded-xl border border-stone-300 px-3 py-2 text-sm focus:border-albany-green focus:outline-none"
              />
            </div>

            <div className="flex gap-2">
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-albany-green px-4 py-2 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Menyimpan...' : editingId ? 'Simpan Perubahan' : 'Tambah Kategori'}
              </button>
              {editingId ? (
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-xl border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50 cursor-pointer"
                >
                  Batal
                </button>
              ) : null}
            </div>
          </form>
        </section>

        <section className="rounded-2xl bg-white p-4 border border-stone-200 shadow-xs">
          {loading ? (
            <p className="text-sm text-stone-500">Memuat kategori...</p>
          ) : categories.length === 0 ? (
            <p className="text-sm text-stone-500">Belum ada kategori.</p>
          ) : (
            <ul className="divide-y divide-stone-100 text-sm">
              {categories.map((cat) => (
                <li key={cat.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-medium text-stone-800 truncate">{cat.category_name}</p>
                    {cat.description ? (
                      <p className="text-xs text-stone-500 truncate">{cat.description}</p>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="rounded-full bg-albany-cream px-2.5 py-0.5 text-xs font-medium text-albany-green">
                      {cat.is_active ? 'Aktif' : 'Nonaktif'}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleEdit(cat)}
                      className="rounded-lg border border-stone-300 px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-50 cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleToggleActive(cat)}
                      className="rounded-lg border border-stone-300 px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-50 cursor-pointer"
                    >
                      {cat.is_active ? 'Nonaktifkan' : 'Aktifkan'}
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
