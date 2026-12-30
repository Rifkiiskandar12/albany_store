import { useState } from 'react';
import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../features/auth/hooks/useAuth';
import { useTenant } from '../../features/tenant/hooks/useTenant';
import type { AppRole } from '../../types/domain';

interface NavItem {
  label: string;
  to: string;
}

const ROLE_LABELS: Record<AppRole, string> = {
  owner: 'Owner',
  digital_service_operator: 'Digital Service Operator',
  delivery_operator: 'Delivery Operator',
};

const NAV_BY_ROLE: Record<AppRole, NavItem[]> = {
  owner: [
    { label: 'Beranda', to: '/dashboard' },
    { label: 'Kasir', to: '/dashboard?tab=kasir' },
    { label: 'Inventaris', to: '/dashboard?tab=inventaris' },
    { label: 'Pesanan', to: '/dashboard?tab=pesanan' },
  ],
  digital_service_operator: [
    { label: 'Beranda', to: '/dashboard' },
    { label: 'Transaksi Digital', to: '/dashboard?tab=digital' },
    { label: 'Riwayat', to: '/dashboard?tab=riwayat' },
  ],
  delivery_operator: [
    { label: 'Tugas', to: '/dashboard' },
    { label: 'Pesanan', to: '/dashboard?tab=pesanan' },
    { label: 'Pengiriman', to: '/dashboard?tab=pengiriman' },
  ],
};

interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const { user, signOut } = useAuth();
  const { storeName, role } = useTenant();
  const [signingOut, setSigningOut] = useState(false);

  const navItems = role ? NAV_BY_ROLE[role] : [];
  const roleLabel = role ? ROLE_LABELS[role] : '-';

  const handleLogout = async () => {
    setSigningOut(true);
    try {
      await signOut();
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <div className="min-h-screen bg-albany-cream text-stone-900 pb-24 md:pb-8">
      <header className="sticky top-0 z-20 bg-albany-green text-white shadow-sm">
        <div className="mx-auto max-w-5xl px-4 py-3 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-albany-gold truncate">
              Albany Store
            </p>
            <h1 className="text-base font-bold truncate">{storeName || 'Toko'}</h1>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:block text-right">
              <p className="text-xs font-medium text-white truncate max-w-44">
                {user?.email ?? '-'}
              </p>
              <p className="text-[11px] text-albany-gold">{roleLabel}</p>
            </div>
            <button
              type="button"
              onClick={() => void handleLogout()}
              disabled={signingOut}
              className="rounded-lg border border-white/25 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/10 disabled:opacity-60 cursor-pointer"
            >
              {signingOut ? 'Keluar...' : 'Keluar'}
            </button>
          </div>
        </div>

        {navItems.length > 0 ? (
          <nav className="hidden md:block border-t border-white/15 bg-albany-green/95">
            <div className="mx-auto max-w-5xl px-4 flex gap-4">
              {navItems.map((item) => (
                <NavLink
                  key={item.label}
                  to={item.to}
                  className="py-2.5 text-xs font-medium text-white/85 hover:text-albany-gold"
                >
                  {item.label}
                </NavLink>
              ))}
            </div>
          </nav>
        ) : null}
      </header>

      <main className="mx-auto max-w-5xl px-4 py-5">{children}</main>

      {navItems.length > 0 ? (
        <nav
          aria-label="Navigasi Mobile"
          className="md:hidden fixed bottom-3 left-3 right-3 z-30 rounded-2xl bg-albany-green text-white shadow-lg border border-white/15 px-2 py-2"
        >
          <div className="flex items-center justify-around gap-1">
            {navItems.map((item) => (
              <NavLink
                key={item.label}
                to={item.to}
                className="flex-1 text-center rounded-xl px-2 py-1.5 text-[11px] font-medium text-white/90 hover:bg-white/10"
              >
                {item.label}
              </NavLink>
            ))}
          </div>
        </nav>
      ) : null}
    </div>
  );
}
