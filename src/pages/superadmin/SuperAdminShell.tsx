import { useEffect, useState, type ReactNode } from 'react';
import {
  LayoutDashboard,
  Building2,
  Users,
  CreditCard,
  CalendarCheck,
  CircleDollarSign,
  Clock,
  Activity,
} from 'lucide-react';
import { AdminLayout, type NavItem } from '@/components/layout/AdminLayout';
import { supabase } from '@/lib/supabase';
import type { Business, Appointment } from '@/lib/database.types';
import { StatCard, PageHeader, Badge, Spinner } from '@/components/ui/Primitives';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';

const navItems: NavItem[] = [
  { to: '/super-admin', label: 'Обзор', icon: <LayoutDashboard className="h-4.5 w-4.5" />, end: true },
  { to: '/super-admin/businesses', label: 'Компании', icon: <Building2 className="h-4.5 w-4.5" /> },
  { to: '/super-admin/users', label: 'Пользователи', icon: <Users className="h-4.5 w-4.5" /> },
  {
    to: '/super-admin/subscriptions',
    label: 'Подписки',
    icon: <CreditCard className="h-4.5 w-4.5" />,
  },
];

export function SuperAdminLayout({ children }: { children: ReactNode }) {
  return (
    <AdminLayout navItems={navItems}>
      {children}
    </AdminLayout>
  );
}

export function usePlatformStats() {
  const [stats, setStats] = useState<{
    businesses: Business[];
    appointments: Appointment[];
    loading: boolean;
  }>({ businesses: [], appointments: [], loading: true });

  useEffect(() => {
    (async () => {
      const [bizRes, apptRes] = await Promise.all([
        supabase.from('businesses').select('*').order('created_at', { ascending: false }),
        supabase
          .from('appointments')
          .select('*')
          .gte('scheduled_at', new Date(Date.now() - 27 * 86400000).toISOString()),
      ]);
      setStats({
        businesses: bizRes.data ?? [],
        appointments: apptRes.data ?? [],
        loading: false,
      });
    })();
  }, []);

  return stats;
}

const dayNames = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];

export function SuperAdminOverview() {
  const { businesses, appointments, loading } = usePlatformStats();

  if (loading) return <Spinner />;

  const active = businesses.filter((b) => b.status === 'active').length;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayCount = appointments.filter(
    (a) => new Date(a.scheduled_at) >= today
  ).length;

  const revenuePerDay = new Map<string, number>();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    revenuePerDay.set(d.toISOString().slice(0, 10), 0);
  }
  for (const a of appointments) {
    const key = a.scheduled_at.slice(0, 10);
    if (revenuePerDay.has(key)) revenuePerDay.set(key, (revenuePerDay.get(key) ?? 0) + 1);
  }
  const chartData = Array.from(revenuePerDay.entries()).map(([date, count]) => ({
    day: dayNames[new Date(date).getDay()],
    count,
  }));

  const statusDist = ['active', 'pending', 'suspended'].map((s) => ({
    name:
      s === 'active' ? 'Активные' : s === 'pending' ? 'На модерации' : 'Приостановлены',
    value: businesses.filter((b) => b.status === s).length,
  }));

  return (
    <>
      <PageHeader title="Обзор платформы" subtitle="Ключевые метрики AutoFlow в реальном времени" />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Компаний" value={businesses.length} icon={<Building2 className="h-5 w-5" />} hint={`${active} активных`} />
        <StatCard label="Записей (28 дней)" value={appointments.length} icon={<CalendarCheck className="h-5 w-5" />} />
        <StatCard label="Записей сегодня и позже" value={todayCount} icon={<Clock className="h-5 w-5" />} />
        <StatCard label="Средняя загрузка" value={`${Math.min(100, Math.round((appointments.length / Math.max(1, businesses.length * 84)) * 100))}%`} icon={<Activity className="h-5 w-5" />} />
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-5">
        <div className="card p-6 lg:col-span-3">
          <h3 className="font-display text-base font-semibold text-graphite-900">
            Записи за последние 7 дней
          </h3>
          <div className="mt-6 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e7e7ea" vertical={false} />
                <XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fill: '#74767f', fontSize: 12 }} />
                <YAxis tickLine={false} axisLine={false} tick={{ fill: '#74767f', fontSize: 12 }} allowDecimals={false} />
                <Tooltip cursor={{ fill: 'rgba(13,14,18,0.04)' }} contentStyle={{ borderRadius: 12, border: '1px solid #e7e7ea' }} />
                <Bar dataKey="count" fill="#0d0e12" radius={[6, 6, 0, 0]} maxBarSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="card p-6 lg:col-span-2">
          <h3 className="font-display text-base font-semibold text-graphite-900">
            Компании по статусу
          </h3>
          <div className="mt-6 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={statusDist}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e7e7ea" vertical={false} />
                <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fill: '#74767f', fontSize: 11 }} />
                <YAxis tickLine={false} axisLine={false} tick={{ fill: '#74767f', fontSize: 12 }} allowDecimals={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e7e7ea' }} />
                <Line type="monotone" dataKey="value" stroke="#1fa96b" strokeWidth={2.5} dot={{ r: 4, fill: '#1fa96b' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="card mt-6 p-6">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-base font-semibold text-graphite-900">
            Последние компании
          </h3>
          <span className="text-xs text-graphite-400">по дате подключения</span>
        </div>
        <div className="mt-4 divide-y divide-graphite-100">
          {businesses.slice(0, 5).map((b) => (
            <div key={b.id} className="flex items-center justify-between py-3.5">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-graphite-100 text-graphite-600">
                  <CircleDollarSign className="h-4 w-4" />
                </span>
                <div>
                  <div className="text-sm font-medium text-graphite-900">{b.name}</div>
                  <div className="text-xs text-graphite-400">{b.city || '—'}</div>
                </div>
              </div>
              <Badge tone={b.status === 'active' ? 'success' : b.status === 'pending' ? 'warning' : 'danger'}>
                {b.status === 'active' ? 'Активна' : b.status === 'pending' ? 'На модерации' : 'Приостановлена'}
              </Badge>
            </div>
          ))}
          {businesses.length === 0 && (
            <p className="py-6 text-sm text-graphite-400">Пока нет подключённых компаний.</p>
          )}
        </div>
      </div>
    </>
  );
}
