import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { AppShell } from '../../components/layout/AppShell';
import type { AppRole } from '../../types/domain';
import { useTenant } from '../tenant/hooks/useTenant';
import {
  createStoreInvitation,
  fetchStoreInvitations,
  fetchStoreMembers,
  revokeStoreInvitation,
  setStoreMemberStatus,
} from './services/teamService';
import type { StoreInvitationItem, StoreMemberItem } from './services/teamService';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function TeamManagementPage() {
  const { storeId } = useTenant();
  const [members, setMembers] = useState<StoreMemberItem[]>([]);
  const [invitations, setInvitations] = useState<StoreInvitationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<Exclude<AppRole, 'owner'>>('digital_service_operator');
  const [submitting, setSubmitting] = useState(false);
  const [inviteFeedback, setInviteFeedback] = useState<string | null>(null);
  const [manualLink, setManualLink] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!storeId) return;
    setLoading(true);
    setError(null);
    try {
      const [membersData, invitationsData] = await Promise.all([
        fetchStoreMembers(storeId),
        fetchStoreInvitations(),
      ]);
      setMembers(membersData);
      setInvitations(invitationsData);
    } catch {
      setError('Gagal memuat data anggota dan undangan. Pastikan MFA Owner (AAL2) aktif.');
    } finally {
      setLoading(false);
    }
  }, [storeId]);

  useEffect(() => {
    if (!storeId) return;
    let active = true;

    Promise.all([fetchStoreMembers(storeId), fetchStoreInvitations()])
      .then(([membersData, invitationsData]) => {
        if (!active) return;
        setMembers(membersData);
        setInvitations(invitationsData);
        setError(null);
      })
      .catch(() => {
        if (!active) return;
        setError('Gagal memuat data anggota dan undangan. Pastikan MFA Owner (AAL2) aktif.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [storeId]);

  const handleInvite = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setInviteFeedback(null);
    setManualLink(null);
    setError(null);

    const trimmedEmail = inviteEmail.trim();
    if (!trimmedEmail || !EMAIL_REGEX.test(trimmedEmail)) {
      setError('Format email penerima tidak valid.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await createStoreInvitation(trimmedEmail, inviteRole);
      setInviteEmail('');
      if (res.email_sent) {
        setInviteFeedback('Undangan berhasil dikirim melalui email (berlaku 1 jam).');
      } else {
        setInviteFeedback(
          'Undangan berhasil dibuat (pengiriman email belum dikonfigurasi). Bagikan tautan berikut secara privat:'
        );
        if (res.invitation_link) {
          setManualLink(res.invitation_link);
        }
      }
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat undangan.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRevoke = async (invitationId: string) => {
    setError(null);
    try {
      await revokeStoreInvitation(invitationId);
      await loadData();
    } catch {
      setError('Gagal mencabut undangan.');
    }
  };

  const handleToggleMember = async (member: StoreMemberItem) => {
    setError(null);
    const nextStatus = member.status === 'active' ? 'inactive' : 'active';
    try {
      await setStoreMemberStatus(member.id, nextStatus);
      await loadData();
    } catch {
      setError('Gagal mengubah status anggota.');
    }
  };

  return (
    <AppShell>
      <div className="space-y-5">
        <section className="rounded-2xl bg-white p-4 border border-stone-200 shadow-xs">
          <h2 className="text-base font-bold text-albany-green mb-3">Undang Anggota Baru</h2>

          {error ? (
            <div role="alert" className="mb-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </div>
          ) : null}

          {inviteFeedback ? (
            <div role="status" className="mb-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800 space-y-1">
              <p>{inviteFeedback}</p>
              {manualLink ? (
                <p className="font-mono text-xs break-all bg-white p-2 rounded border border-emerald-200">
                  {manualLink}
                </p>
              ) : null}
            </div>
          ) : null}

          <form onSubmit={handleInvite} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="email"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="email.anggota@contoh.com"
              disabled={submitting}
              className="rounded-xl border border-stone-300 px-3 py-2 text-sm focus:border-albany-green focus:outline-none"
            />
            <select
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value as Exclude<AppRole, 'owner'>)}
              disabled={submitting}
              className="rounded-xl border border-stone-300 px-3 py-2 text-sm bg-white focus:border-albany-green focus:outline-none"
            >
              <option value="digital_service_operator">Digital Service Operator</option>
              <option value="delivery_operator">Delivery Operator</option>
            </select>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-albany-green px-4 py-2 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Memproses...' : 'Kirim Undangan'}
            </button>
          </form>
        </section>

        <section className="rounded-2xl bg-white p-4 border border-stone-200 shadow-xs">
          <h2 className="text-base font-bold text-albany-green mb-3">Daftar Anggota</h2>
          {loading ? (
            <p className="text-sm text-stone-500">Memuat anggota...</p>
          ) : members.length === 0 ? (
            <p className="text-sm text-stone-500">Belum ada anggota.</p>
          ) : (
            <ul className="divide-y divide-stone-100 text-sm">
              {members.map((m) => (
                <li key={m.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-medium text-stone-800 truncate">{m.user_id}</p>
                    <p className="text-xs text-stone-500">{m.role}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-albany-cream px-2.5 py-0.5 text-xs font-medium text-albany-green">
                      {m.status}
                    </span>
                    {m.role !== 'owner' ? (
                      <button
                        type="button"
                        onClick={() => void handleToggleMember(m)}
                        className="rounded-lg border border-stone-300 px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-50 cursor-pointer"
                      >
                        {m.status === 'active' ? 'Nonaktifkan' : 'Aktifkan'}
                      </button>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl bg-white p-4 border border-stone-200 shadow-xs">
          <h2 className="text-base font-bold text-albany-green mb-3">Riwayat Undangan</h2>
          {loading ? (
            <p className="text-sm text-stone-500">Memuat undangan...</p>
          ) : invitations.length === 0 ? (
            <p className="text-sm text-stone-500">Belum ada undangan.</p>
          ) : (
            <ul className="divide-y divide-stone-100 text-sm">
              {invitations.map((inv) => (
                <li key={inv.invitation_id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-medium text-stone-800 truncate">{inv.invitee_email}</p>
                    <p className="text-xs text-stone-500">{inv.invited_role}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-albany-cream px-2.5 py-0.5 text-xs font-medium text-albany-green">
                      {inv.invitation_status}
                    </span>
                    {inv.invitation_status === 'pending' ? (
                      <button
                        type="button"
                        onClick={() => void handleRevoke(inv.invitation_id)}
                        className="rounded-lg border border-red-200 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50 cursor-pointer"
                      >
                        Cabut
                      </button>
                    ) : null}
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
