import { useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  CalendarCheck,
  Sparkles,
  Settings,
  Globe,
  AlertCircle,
  Users,
  BarChart3,
} from 'lucide-react';
import { AdminLayout, type NavItem } from '@/components/layout/AdminLayout';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import type { Business } from '@/lib/database.types';
import { Spinner } from '@/components/ui/Primitives';

const navItems: NavItem[] = [
  { to: '/dashboard', label: 'Обзор', icon: <LayoutDashboard className="h-4.5 w-4.5" />, end: true },
  { to: '/dashboard/appointments', label: 'Записи', icon: <CalendarCheck className="h-4.5 w-4.5" /> },
  { to: '/dashboard/services', label: 'Услуги', icon: <Sparkles className="h-4.5 w-4.5" /> },
  { to: '/dashboard/customers', label: 'Клиенты', icon: <Users className="h-4.5 w-4.5" /> },
  { to: '/dashboard/analytics', label: 'Аналитика', icon: <BarChart3 className="h-4.5 w-4.5" /> },
  { to: '/dashboard/settings', label: 'Настройки', icon: <Settings className="h-4.5 w-4.5" /> },
];

export function useActiveBusiness(): Business | null {
  const { businesses } = useAuth();
  const location = useLocation();
  const slug = new URLSearchParams(location.search).get('b');
  return (slug ? businesses.find((b) => b.slug === slug) : null) ?? businesses[0] ?? null;
}

export function DashboardLayout({ children }: { children: ReactNode }) {
  const { businesses, loading } = useAuth();
  const location = useLocation();
  const [active, setActive] = useState<Business | null>(null);

  useEffect(() => {
    const slug = new URLSearchParams(location.search).get('b');
    setActive(
      (slug ? businesses.find((b) => b.slug === slug) : null) ?? businesses[0] ?? null
    );
  }, [businesses, location.search]);

  if (loading) return <Spinner label="Загрузка панели..." />;

  if (!active) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
          <AlertCircle className="h-7 w-7" />
        </span>
        <h1 className="mt-5 font-display text-2xl font-bold text-ink-950">
          Компания не найдена
        </h1>
        <p className="mt-2 max-w-md text-sm text-ink-500">
          Ваш аккаунт пока не привязан к компании. Если вы только что зарегистрировались, обновите
          страницу — данные появятся автоматически.
        </p>
        <div className="mt-6 flex gap-3">
          <button className="btn-secondary" onClick={() => window.location.reload()}>
            Обновить
          </button>
          <Link to="/" className="btn-primary">
            На главную
          </Link>
        </div>
      </div>
    );
  }

  const publicUrl = `/business/${active.slug}`;

  return (
    <AdminLayout
      navItems={navItems}
      footer={
        <a
          href={publicUrl}
          target="_blank"
          rel="noreferrer"
          className="mt-3 flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-ink-400 transition-colors hover:bg-white/5 hover:text-white"
        >
          <Globe className="h-3.5 w-3.5" />
          Открыть сайт компании
        </a>
      }
    >
      {businesses.length > 1 && (
        <div className="mb-6 flex gap-2 overflow-x-auto pb-1">
          {businesses.map((b) => (
            <Link
              key={b.id}
              to={`/dashboard?b=${b.slug}`}
              className={`flex-none rounded-full border px-4 py-1.5 text-xs font-medium transition-colors ${
                b.id === active.id
                  ? 'border-ink-950 bg-ink-950 text-white'
                  : 'border-ink-200 bg-white text-ink-600 hover:border-ink-300'
              }`}
            >
              {b.name}
            </Link>
          ))}
        </div>
      )}
      {children}
    </AdminLayout>
  );
}

export async function ensureSettings(businessId: string) {
  const { data } = await supabase
    .from('business_settings')
    .select('*')
    .eq('business_id', businessId)
    .maybeSingle();
  if (data) return data;
  const { data: created } = await supabase
    .from('business_settings')
    .insert({ business_id: businessId })
    .select()
    .maybeSingle();
  return created;
}
