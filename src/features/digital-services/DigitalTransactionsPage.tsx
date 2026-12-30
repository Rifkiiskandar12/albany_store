import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { AppShell } from '../../components/layout/AppShell';
import { useTenant } from '../tenant/hooks/useTenant';
import {
  createDigitalTransaction,
  fetchDigitalTransactions,
  updateDigitalTransactionStatus,
} from './services/digitalService';
import type {
  DigitalServiceType,
  DigitalTxRecord,
  DigitalTxStatus,
} from './services/digitalService';

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value);
}

export function DigitalTransactionsPage() {
  const { storeId } = useTenant();
  const [transactions, setTransactions] = useState<DigitalTxRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [serviceType, setServiceType] = useState<DigitalServiceType>('e_wallet');
  const [providerName, setProviderName] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [transactionAmount, setTransactionAmount] = useState('');
  const [serviceFee, setServiceFee] = useState('');
  const [status, setStatus] = useState<DigitalTxStatus>('success');
  const [submitting, setSubmitting] = useState(false);

  const reload = useCallback(async () => {
    if (!storeId) return;
    try {
      const data = await fetchDigitalTransactions(storeId);
      setTransactions(data);
      setError(null);
    } catch {
      setError('Gagal memuat transaksi digital.');
    } finally {
      setLoading(false);
    }
  }, [storeId]);

  useEffect(() => {
    if (!storeId) return;
    let active = true;
    fetchDigitalTransactions(storeId)
      .then((data) => {
        if (!active) return;
        setTransactions(data);
        setError(null);
      })
      .catch(() => {
        if (!active) return;
        setError('Gagal memuat transaksi digital.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [storeId]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const amount = Number(transactionAmount);
    const fee = Number(serviceFee || 0);
    if (Number.isNaN(amount) || amount <= 0) {
      setError('Nominal transaksi harus lebih dari 0.');
      return;
    }

    setSubmitting(true);
    try {
      await createDigitalTransaction({
        serviceType,
        transactionAmount: amount,
        serviceFee: fee,
        status,
        providerName,
        customerName,
      });
      setTransactionAmount('');
      setServiceFee('');
      setProviderName('');
      setCustomerName('');
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan transaksi digital.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (id: string, newStatus: DigitalTxStatus) => {
    setError(null);
    try {
      await updateDigitalTransactionStatus(id, newStatus);
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memperbarui status.');
    }
  };

  return (
    <AppShell>
      <div className="space-y-5">
        <h2 className="text-lg font-bold text-albany-green">Layanan Transaksi Digital</h2>

        {error ? (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        ) : null}

        <section className="rounded-2xl bg-white p-4 border border-stone-200 shadow-xs text-sm space-y-3">
          <h3 className="font-semibold text-albany-green">Catat Transaksi Digital</h3>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select
              value={serviceType}
              onChange={(e) => setServiceType(e.target.value as DigitalServiceType)}
              className="rounded-xl border border-stone-300 px-3 py-2 bg-white"
            >
              <option value="e_wallet">E-Wallet</option>
              <option value="bank_transfer">Transfer Bank</option>
              <option value="cash_withdrawal">Tarik Tunai</option>
              <option value="other">Lainnya</option>
            </select>
            <input
              type="text"
              value={providerName}
              onChange={(e) => setProviderName(e.target.value)}
              placeholder="Platform / Provider (mis. DANA, SeaBank)"
              className="rounded-xl border border-stone-300 px-3 py-2"
            />
            <input
              type="number"
              min="1"
              value={transactionAmount}
              onChange={(e) => setTransactionAmount(e.target.value)}
              placeholder="Nominal transaksi *"
              className="rounded-xl border border-stone-300 px-3 py-2"
            />
            <input
              type="number"
              min="0"
              value={serviceFee}
              onChange={(e) => setServiceFee(e.target.value)}
              placeholder="Biaya layanan"
              className="rounded-xl border border-stone-300 px-3 py-2"
            />
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Nama pelanggan (opsional)"
              className="rounded-xl border border-stone-300 px-3 py-2"
            />
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as DigitalTxStatus)}
              className="rounded-xl border border-stone-300 px-3 py-2 bg-white"
            >
              <option value="success">Success</option>
              <option value="failed">Failed</option>
              <option value="cancelled">Cancelled</option>
            </select>
            <button
              type="submit"
              disabled={submitting}
              className="sm:col-span-2 rounded-xl bg-albany-green px-4 py-2 font-semibold text-white disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Menyimpan...' : 'Simpan Transaksi Digital'}
            </button>
          </form>
        </section>

        <section className="rounded-2xl bg-white p-4 border border-stone-200 shadow-xs">
          <h3 className="text-sm font-semibold text-albany-green mb-3">Riwayat Transaksi Digital</h3>
          {loading ? (
            <p className="text-sm text-stone-500">Memuat riwayat...</p>
          ) : transactions.length === 0 ? (
            <p className="text-sm text-stone-500">Belum ada transaksi digital.</p>
          ) : (
            <ul className="divide-y divide-stone-100 text-sm">
              {transactions.map((tx) => (
                <li key={tx.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-stone-800">
                      {tx.service_type} {tx.provider_name ? `(${tx.provider_name})` : ''}
                    </p>
                    <p className="text-xs text-stone-500">
                      Total: {formatCurrency(tx.customer_total)} • Pelanggan: {tx.customer_name ?? '-'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-albany-cream px-2.5 py-0.5 text-xs font-medium text-albany-green">
                      {tx.status}
                    </span>
                    <select
                      value={tx.status}
                      onChange={(e) => void handleStatusChange(tx.id, e.target.value as DigitalTxStatus)}
                      className="rounded-lg border border-stone-300 px-2 py-1 text-xs bg-white"
                    >
                      <option value="success">success</option>
                      <option value="failed">failed</option>
                      <option value="cancelled">cancelled</option>
                    </select>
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
