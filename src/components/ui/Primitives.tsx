import type { ReactNode } from 'react';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}

export function PageHeader({ title, subtitle, actions }: PageHeaderProps) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-8">
      <div>
        <h1 className="font-display text-xl font-bold text-ink-950 tracking-tight sm:text-2xl">
          {title}
        </h1>
        {subtitle && <p className="mt-1 text-sm text-ink-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
    </div>
  );
}

interface StatCardProps {
  label: string;
  value: string | number;
  hint?: string;
  icon?: ReactNode;
  tone?: 'default' | 'brand' | 'lime';
}

export function StatCard({ label, value, hint, icon, tone = 'default' }: StatCardProps) {
  const accent =
    tone === 'brand'
      ? 'bg-brand-50 text-brand-700'
      : tone === 'lime'
        ? 'bg-lime-50 text-ink-950'
        : 'bg-milk-200 text-ink-600';
  return (
    <div className="card p-5 transition-shadow duration-300 hover:shadow-lift">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wide text-ink-400">{label}</span>
        {icon && (
          <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${accent}`}>
            {icon}
          </span>
        )}
      </div>
      <div className="mt-3 font-display text-2xl font-bold text-ink-950 tracking-tight sm:text-3xl">
        {value}
      </div>
      {hint && <div className="mt-1 text-xs text-ink-400">{hint}</div>}
    </div>
  );
}

const badgeTones = {
  neutral: 'bg-milk-200 text-ink-700',
  success: 'bg-lime-50 text-ink-950 ring-1 ring-lime-200',
  warning: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200',
  danger: 'bg-red-50 text-red-700 ring-1 ring-red-200',
  info: 'bg-brand-50 text-brand-700 ring-1 ring-brand-200',
  dark: 'bg-ink-950 text-white',
} as const;

export type BadgeTone = keyof typeof badgeTones;

export function Badge({ tone = 'neutral', children }: { tone?: BadgeTone; children: ReactNode }) {
  return <span className={`badge ${badgeTones[tone]}`}>{children}</span>;
}

export function EmptyState({
  icon,
  title,
  description,
}: {
  icon: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="card flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-milk-200 text-ink-500">
        {icon}
      </div>
      <h3 className="mt-4 font-display text-base font-semibold text-ink-950">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-ink-500">{description}</p>
    </div>
  );
}

export function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3">
      <div className="h-7 w-7 animate-spin rounded-full border-2 border-ink-200 border-t-brand-600" />
      {label && <span className="text-sm text-ink-400">{label}</span>}
    </div>
  );
}
