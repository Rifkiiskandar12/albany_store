import type { ReactNode } from 'react';

interface AuthLayoutProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
}

export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  return (
    <div className="min-h-screen bg-albany-cream flex flex-col justify-center px-4 py-8">
      <div className="mx-auto w-full max-w-md bg-white rounded-2xl shadow-sm border border-stone-200 p-6">
        <div className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-albany-gold">
            Albany Store
          </p>
          <h1 className="mt-1 text-2xl font-bold text-albany-green">{title}</h1>
          {subtitle ? <p className="mt-1 text-sm text-stone-600">{subtitle}</p> : null}
        </div>
        {children}
      </div>
    </div>
  );
}
