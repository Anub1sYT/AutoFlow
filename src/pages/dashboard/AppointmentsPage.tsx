import { useEffect, useMemo, useState } from 'react';
import { CalendarCheck, Filter, MoreHorizontal, CheckCircle2, XCircle, Wrench } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { PageHeader, EmptyState, Spinner } from '@/components/ui/Primitives';
import { useActiveBusiness } from '@/pages/dashboard/DashboardShell';
import type { Appointment, Service, Customer } from '@/lib/database.types';
import { AppointmentStatusBadge } from '@/pages/dashboard/OverviewPage';

interface AppointmentRow extends Appointment {
  service: Pick<Service, 'name' | 'price_cents' | 'duration_min'> | null;
  customer: Pick<Customer, 'full_name' | 'phone'> | null;
}

type StatusFilter = 'all' | Appointment['status'];

const filterLabels: Record<StatusFilter, string> = {
  all: 'Все',
  pending: 'Ожидают',
  confirmed: 'Подтверждённые',
  in_progress: 'В работе',
  completed: 'Завершённые',
  canceled: 'Отменённые',
};

export function AppointmentsPage() {
  const business = useActiveBusiness();
  const [rows, setRows] = useState<AppointmentRow[] | null>(null);
  const [filter, setFilter] = useState<StatusFilter>('all');

  const load = async () => {
    if (!business) return;
    const res = await supabase
      .from('appointments')
      .select('*, service:services(name, price_cents, duration_min), customer:customers(full_name, phone)')
      .eq('business_id', business.id)
      .order('scheduled_at', { ascending: false })
      .limit(200);
    setRows((res.data ?? []) as unknown as AppointmentRow[]);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [business?.id]);

  const updateStatus = async (id: string, status: Appointment['status']) => {
    await supabase.from('appointments').update({ status }).eq('id', id);
    await load();
  };

  const filtered = useMemo(
    () => (rows ?? []).filter((r) => filter === 'all' || r.status === filter),
    [rows, filter]
  );

  if (!business) return null;
  if (!rows) return <Spinner />;

  return (
    <>
      <PageHeader title="Записи" subtitle="Управление бронями клиентов" />

      <div className="mb-6 flex gap-2 overflow-x-auto pb-1">
        {(Object.keys(filterLabels) as StatusFilter[]).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`flex-none rounded-full border px-4 py-1.5 text-xs font-medium transition-all duration-150 ${
              filter === f
                ? 'border-graphite-900 bg-graphite-900 text-white'
                : 'border-graphite-200 bg-white text-graphite-600 hover:border-graphite-300'
            }`}
          >
            {filterLabels[f]}
            {f !== 'all' && (
              <span className="ml-1.5 text-[10px] opacity-60">
                {rows.filter((r) => r.status === f).length}
              </span>
            )}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<CalendarCheck className="h-6 w-6" />}
          title="Записей нет"
          description={
            filter === 'all'
              ? 'Как только клиент забронирует время через сайт компании, запись появится здесь.'
              : 'В этой категории пока нет записей.'
          }
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-graphite-100 bg-graphite-50/60 text-left text-xs font-medium uppercase tracking-wide text-graphite-400">
                  <th className="px-6 py-3.5">Время</th>
                  <th className="px-6 py-3.5">Клиент</th>
                  <th className="px-6 py-3.5">Услуга</th>
                  <th className="px-6 py-3.5">Стоимость</th>
                  <th className="px-6 py-3.5">Статус</th>
                  <th className="px-6 py-3.5 text-right">Действия</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-graphite-100">
                {filtered.map((a) => (
                  <tr key={a.id} className="transition-colors hover:bg-graphite-50/50">
                    <td className="px-6 py-4">
                      <div className="font-medium text-graphite-900">
                        {new Date(a.scheduled_at).toLocaleString('ru-RU', {
                          day: 'numeric',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-graphite-900">{a.customer?.full_name ?? '—'}</div>
                      <div className="text-xs text-graphite-400">{a.customer?.phone ?? ''}</div>
                    </td>
                    <td className="px-6 py-4 text-graphite-600">{a.service?.name ?? '—'}</td>
                    <td className="px-6 py-4 text-graphite-900">
                      {((a.service?.price_cents ?? 0) / 100).toLocaleString('ru-RU')} ₽
                    </td>
                    <td className="px-6 py-4">
                      <AppointmentStatusBadge status={a.status} />
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-1">
                        {a.status === 'pending' && (
                          <button
                            onClick={() => updateStatus(a.id, 'confirmed')}
                            className="btn-ghost text-xs"
                            title="Подтвердить"
                          >
                            <CheckCircle2 className="h-4 w-4 text-accent-600" />
                          </button>
                        )}
                        {a.status === 'confirmed' && (
                          <button
                            onClick={() => updateStatus(a.id, 'in_progress')}
                            className="btn-ghost text-xs"
                            title="Начать работу"
                          >
                            <Wrench className="h-4 w-4 text-sky-600" />
                          </button>
                        )}
                        {(a.status === 'in_progress' || a.status === 'confirmed') && (
                          <button
                            onClick={() => updateStatus(a.id, 'completed')}
                            className="btn-ghost text-xs"
                            title="Завершить"
                          >
                            <CheckCircle2 className="h-4 w-4 text-graphite-500" />
                          </button>
                        )}
                        {a.status !== 'canceled' && a.status !== 'completed' && (
                          <button
                            onClick={() => updateStatus(a.id, 'canceled')}
                            className="btn-ghost text-xs"
                            title="Отменить"
                          >
                            <XCircle className="h-4 w-4 text-red-500" />
                          </button>
                        )}
                        {a.status === 'completed' && <MoreHorizontal className="h-4 w-4 text-graphite-300" />}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="mt-4 flex items-center gap-2 text-xs text-graphite-400">
        <Filter className="h-3.5 w-3.5" />
        Показано записей: {filtered.length} из {rows.length}
      </div>
    </>
  );
}
