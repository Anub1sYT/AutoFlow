import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarCheck,
  Users,
  Sparkles,
  ArrowRight,
  Clock,
  TrendingUp,
  CircleDollarSign,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { supabase } from '@/lib/supabase';
import { PageHeader, StatCard, Badge, Spinner } from '@/components/ui/Primitives';
import { useActiveBusiness } from '@/pages/dashboard/DashboardShell';
import { useAuth } from '@/contexts/AuthContext';
import type { Appointment, Service, Customer } from '@/lib/database.types';

interface AppointmentRow extends Appointment {
  service: Pick<Service, 'name'> | null;
  customer: Pick<Customer, 'full_name'> | null;
}

const statusMeta: Record<
  Appointment['status'],
  { label: string; tone: 'warning' | 'info' | 'success' | 'danger' | 'neutral' }
> = {
  pending: { label: 'Ожидает', tone: 'warning' },
  confirmed: { label: 'Подтверждена', tone: 'info' },
  in_progress: { label: 'В работе', tone: 'info' },
  completed: { label: 'Завершена', tone: 'success' },
  canceled: { label: 'Отменена', tone: 'danger' },
};

export function AppointmentStatusBadge({ status }: { status: Appointment['status'] }) {
  return <Badge tone={statusMeta[status].tone}>{statusMeta[status].label}</Badge>;
}

export function DashboardOverviewPage() {
  const { profile } = useAuth();
  const business = useActiveBusiness();
  const [appointments, setAppointments] = useState<AppointmentRow[] | null>(null);
  const [serviceCount, setServiceCount] = useState(0);
  const [customerCount, setCustomerCount] = useState(0);
  const [weekRevenue, setWeekRevenue] = useState(0);
  const [completedCount, setCompletedCount] = useState(0);

  useEffect(() => {
    if (!business) return;
    (async () => {
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);
      const weekAgo = new Date(todayStart);
      weekAgo.setDate(weekAgo.getDate() - 6);

      const [apptRes, svcRes, custRes, weekRes] = await Promise.all([
        supabase
          .from('appointments')
          .select('*, service:services(name, price_cents), customer:customers(full_name)')
          .eq('business_id', business.id)
          .gte('scheduled_at', todayStart.toISOString())
          .order('scheduled_at', { ascending: true })
          .limit(50),
        supabase.from('services').select('id', { count: 'exact' }).eq('business_id', business.id),
        supabase
          .from('customers')
          .select('id', { count: 'exact' })
          .eq('business_id', business.id),
        supabase
          .from('appointments')
          .select('scheduled_at, status, service:services(price_cents)')
          .eq('business_id', business.id)
          .gte('scheduled_at', weekAgo.toISOString()),
      ]);
      setAppointments((apptRes.data ?? []) as unknown as AppointmentRow[]);
      setServiceCount(svcRes.count ?? 0);
      setCustomerCount(custRes.count ?? 0);

      const weekRows = (weekRes.data ?? []) as unknown as {
        scheduled_at: string;
        status: Appointment['status'];
        service: { price_cents: number } | null;
      }[];
      const completed = weekRows.filter((r) => r.status === 'completed');
      setCompletedCount(completed.length);
      setWeekRevenue(
        completed.reduce((sum, r) => sum + (r.service?.price_cents ?? 0), 0)
      );
    })();
  }, [business]);

  if (!business) return null;
  if (!appointments) return <Spinner />;

  const firstName = profile?.full_name?.split(' ')[0] || 'партнёр';
  const upcoming = appointments.filter(
    (a) => a.status !== 'canceled' && a.status !== 'completed'
  ).length;

  // weekly revenue chart
  const todayMidnight = new Date();
  todayMidnight.setHours(0, 0, 0, 0);
  const perDay = new Map<string, number>();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(todayMidnight);
    d.setDate(d.getDate() - i);
    perDay.set(d.toISOString().slice(0, 10), 0);
  }
  const weekRows = appointments;
  for (const a of weekRows) {
    const key = a.scheduled_at.slice(0, 10);
    if (perDay.has(key) && a.status === 'completed') {
      const svc = a.service as { price_cents?: number } | null;
      perDay.set(key, (perDay.get(key) ?? 0) + (svc?.price_cents ?? 0));
    }
  }
  const revenueChart = Array.from(perDay.entries()).map(([date, cents]) => ({
    label: new Date(date).toLocaleDateString('ru-RU', { weekday: 'short' }),
    revenue: Math.round(cents / 100),
  }));

  // status distribution
  const statusCounts: Record<string, number> = {};
  for (const a of appointments) statusCounts[a.status] = (statusCounts[a.status] ?? 0) + 1;
  const statusChart = Object.entries(statusMeta).map(([key, meta]) => ({
    label: meta.label,
    count: statusCounts[key] ?? 0,
  }));

  return (
    <>
      <PageHeader
        title={`Здравствуйте, ${firstName}`}
        subtitle={`Сводка по компании «${business.name}» на сегодня`}
        actions={
          <Link to={`/business/${business.slug}`} className="btn-secondary">
            Открыть сайт
            <ArrowRight className="h-4 w-4" />
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Записей впереди"
          value={upcoming}
          icon={<CalendarCheck className="h-4 w-4" />}
          tone="brand"
        />
        <StatCard
          label="Выручка за неделю"
          value={`${(weekRevenue / 100).toLocaleString('ru-RU')} ₽`}
          icon={<CircleDollarSign className="h-4 w-4" />}
          tone="lime"
          hint={`${completedCount} завершено`}
        />
        <StatCard
          label="Клиентов"
          value={customerCount}
          icon={<Users className="h-4 w-4" />}
        />
        <StatCard
          label="Услуг"
          value={serviceCount}
          icon={<Sparkles className="h-4 w-4" />}
        />
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-5">
        {/* Revenue chart */}
        <div className="card p-6 lg:col-span-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-semibold text-ink-950">
                Выручка за неделю
              </h3>
              <p className="mt-0.5 text-xs text-ink-400">по завершённым записям</p>
            </div>
            <span className="flex items-center gap-1.5 rounded-lg bg-lime-50 px-2.5 py-1 text-xs font-semibold text-ink-950 ring-1 ring-lime-200">
              <TrendingUp className="h-3.5 w-3.5" />
              {weekRevenue > 0 ? '+' : ''}{Math.round((weekRevenue / 100)).toLocaleString('ru-RU')} ₽
            </span>
          </div>
          <div className="mt-5 h-60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueChart}>
                <defs>
                  <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#1765E8" stopOpacity={0.2} />
                    <stop offset="100%" stopColor="#1765E8" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e7e8eb" vertical={false} />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: '#85898f', fontSize: 12 }}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: '#85898f', fontSize: 12 }}
                  width={48}
                />
                <Tooltip
                  contentStyle={{ borderRadius: 12, border: '1px solid #e7e8eb', fontSize: 13 }}
                  formatter={(v: unknown) => [`${Number(v).toLocaleString('ru-RU')} ₽`, 'Выручка'] as [string, string]}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#1765E8"
                  strokeWidth={2.5}
                  fill="url(#rev)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Status distribution */}
        <div className="card p-6 lg:col-span-2">
          <h3 className="font-display text-base font-semibold text-ink-950">
            Статусы записей
          </h3>
          <p className="mt-0.5 text-xs text-ink-400">распределение за сегодня</p>
          <div className="mt-5 h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusChart} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#e7e8eb" horizontal={false} />
                <XAxis
                  type="number"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: '#85898f', fontSize: 12 }}
                  allowDecimals={false}
                />
                <YAxis
                  type="category"
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: '#85898f', fontSize: 12 }}
                  width={92}
                />
                <Tooltip
                  contentStyle={{ borderRadius: 12, border: '1px solid #e7e8eb', fontSize: 13 }}
                  cursor={{ fill: 'rgba(16,17,20,0.04)' }}
                />
                <Bar dataKey="count" fill="#101114" radius={[0, 6, 6, 0]} maxBarSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Upcoming appointments */}
      <div className="card mt-6 p-6">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-base font-semibold text-ink-950">
            Ближайшие записи
          </h3>
          <Link
            to="/dashboard/appointments"
            className="flex items-center gap-1 text-xs font-medium text-brand-600 hover:text-brand-700"
          >
            Все записи
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="mt-4 divide-y divide-ink-100">
          {appointments.slice(0, 6).map((a) => (
            <div key={a.id} className="flex items-center justify-between py-3.5">
              <div className="flex items-center gap-4">
                <div className="flex flex-col items-center">
                  <span className="font-display text-sm font-bold text-ink-950">
                    {new Date(a.scheduled_at).toLocaleTimeString('ru-RU', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                  <span className="text-[10px] text-ink-400">
                    {new Date(a.scheduled_at).toLocaleDateString('ru-RU', {
                      day: 'numeric',
                      month: 'short',
                    })}
                  </span>
                </div>
                <div>
                  <div className="text-sm font-medium text-ink-900">
                    {a.customer?.full_name ?? 'Клиент'}
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-ink-400">
                    <Clock className="h-3 w-3" />
                    {a.service?.name ?? 'Услуга'}
                  </div>
                </div>
              </div>
              <AppointmentStatusBadge status={a.status} />
            </div>
          ))}
          {appointments.length === 0 && (
            <div className="py-10 text-center">
              <p className="text-sm text-ink-400">
                Нет предстоящих записей. Поделитесь ссылкой на сайт компании с клиентами.
              </p>
              <Link to={`/business/${business.slug}`} className="btn-secondary mt-4">
                Открыть сайт компании
              </Link>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
