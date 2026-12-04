import { useEffect, useMemo, useState } from 'react';
import { Users, Search, Pencil, X, Car, Phone, Mail, StickyNotes, CalendarCheck, CircleDollarSign } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { PageHeader, EmptyState, Spinner, Badge, type BadgeTone } from '@/components/ui/Primitives';
import { useActiveBusiness } from '@/pages/dashboard/DashboardShell';
import { AppointmentStatusBadge } from '@/pages/dashboard/OverviewPage';
import type { Customer, Vehicle, Appointment, AppointmentStatus } from '@/lib/database.types';

interface AppointmentRow extends Appointment {
  service: { name: string; price_cents: number } | null;
}

interface CustomerStats {
  visits: number;
  totalCents: number;
}

interface VehicleRow extends Vehicle {}

const sortOptions = {
  name: 'По имени',
  visits: 'По посещениям',
  spent: 'По сумме',
} as const;

type SortKey = keyof typeof sortOptions;

const statusMeta: Record<AppointmentStatus, { label: string; tone: BadgeTone }> = {
  pending: { label: 'Ожидает', tone: 'warning' },
  confirmed: { label: 'Подтверждена', tone: 'info' },
  in_progress: { label: 'В работе', tone: 'info' },
  completed: { label: 'Завершена', tone: 'success' },
  canceled: { label: 'Отменена', tone: 'danger' },
};

function formatMoney(cents: number) {
  return `${(cents / 100).toLocaleString('ru-RU')} ₽`;
}

export function CustomersPage() {
  const business = useActiveBusiness();
  const [customers, setCustomers] = useState<Customer[] | null>(null);
  const [vehicles, setVehicles] = useState<VehicleRow[]>([]);
  const [appointments, setAppointments] = useState<AppointmentRow[] | null>(null);
  const [query, setQuery] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('name');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [form, setForm] = useState({ full_name: '', phone: '', email: '', notes: '' });
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const load = async () => {
    if (!business) return;
    const [custRes, vehRes, apptRes] = await Promise.all([
      supabase
        .from('customers')
        .select('*')
        .eq('business_id', business.id)
        .order('full_name', { ascending: true }),
      supabase.from('vehicles').select('*').eq('business_id', business.id),
      supabase
        .from('appointments')
        .select('id, business_id, customer_id, vehicle_id, service_id, status, scheduled_at, notes, created_at, updated_at, service:services(name, price_cents)')
        .eq('business_id', business.id)
        .order('scheduled_at', { ascending: false }),
    ]);
    setCustomers((custRes.data ?? []) as Customer[]);
    setVehicles((vehRes.data ?? []) as VehicleRow[]);
    setAppointments((apptRes.data ?? []) as unknown as AppointmentRow[]);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [business?.id]);

  const statsById = useMemo(() => {
    const map = new Map<string, CustomerStats>();
    for (const a of appointments ?? []) {
      const s = map.get(a.customer_id) ?? { visits: 0, totalCents: 0 };
      if (a.status === 'completed') {
        s.visits += 1;
        s.totalCents += a.service?.price_cents ?? 0;
      }
      map.set(a.customer_id, s);
    }
    return map;
  }, [appointments]);

  const vehiclesByCustomer = useMemo(() => {
    const map = new Map<string, VehicleRow[]>();
    for (const v of vehicles) {
      const list = map.get(v.customer_id) ?? [];
      list.push(v);
      map.set(v.customer_id, list);
    }
    return map;
  }, [vehicles]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = customers ?? [];
    if (q) {
      list = list.filter((c) => {
        if (c.full_name.toLowerCase().includes(q) || c.phone.toLowerCase().includes(q)) return true;
        return (vehiclesByCustomer.get(c.id) ?? []).some((v) =>
          `${v.make} ${v.model} ${v.plate}`.toLowerCase().includes(q)
        );
      });
    }
    const sorted = [...list];
    if (sortKey === 'name') sorted.sort((a, b) => a.full_name.localeCompare(b.full_name, 'ru'));
    if (sortKey === 'visits')
      sorted.sort((a, b) => (statsById.get(b.id)?.visits ?? 0) - (statsById.get(a.id)?.visits ?? 0));
    if (sortKey === 'spent')
      sorted.sort((a, b) => (statsById.get(b.id)?.totalCents ?? 0) - (statsById.get(a.id)?.totalCents ?? 0));
    return sorted;
  }, [customers, query, sortKey, statsById, vehiclesByCustomer]);

  const selected = selectedId ? (customers ?? []).find((c) => c.id === selectedId) ?? null : null;
  const selectedAppointments = useMemo(
    () =>
      selected
        ? (appointments ?? []).filter((a) => a.customer_id === selected.id)
        : [],
    [appointments, selected]
  );

  const openEdit = (c: Customer) => {
    setEditing(c);
    setForm({ full_name: c.full_name, phone: c.phone, email: c.email ?? '', notes: c.notes });
    setSaveError(null);
  };

  const saveEdit = async () => {
    if (!editing) return;
    setSaving(true);
    setSaveError(null);
    const { error } = await supabase
      .from('customers')
      .update({
        full_name: form.full_name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim() || null,
        notes: form.notes,
      })
      .eq('id', editing.id);
    setSaving(false);
    if (error) {
      setSaveError('Не удалось сохранить. Проверьте поля и попробуйте снова.');
      return;
    }
    setEditing(null);
    await load();
  };

  if (!business) return null;
  if (!customers || !appointments) return <Spinner label="Загрузка клиентов..." />;

  return (
    <>
      <PageHeader
        title="Клиенты"
        subtitle="База клиентов компании — собирается автоматически из записей"
      />

      {customers.length === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" />}
          title="Клиентов пока нет"
          description="Как только клиент запишется через сайт компании, он появится здесь вместе с автомобилем и историей визитов."
        />
      ) : (
        <>
          {/* Search + sort */}
          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Поиск по имени, телефону или автомобилю..."
                className="w-full rounded-xl border border-ink-100 bg-white py-2.5 pl-10 pr-4 text-sm text-ink-950 placeholder:text-ink-300 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
              />
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {(Object.keys(sortOptions) as SortKey[]).map((k) => (
                <button
                  key={k}
                  onClick={() => setSortKey(k)}
                  className={`flex-none rounded-full border px-4 py-1.5 text-xs font-medium transition-all duration-150 ${
                    sortKey === k
                      ? 'border-ink-950 bg-ink-950 text-white'
                      : 'border-ink-200 bg-white text-ink-600 hover:border-ink-300'
                  }`}
                >
                  {sortOptions[k]}
                </button>
              ))}
            </div>
          </div>

          {/* Customer list */}
          <div className="card divide-y divide-ink-100 overflow-hidden">
            {filtered.map((c) => {
              const st = statsById.get(c.id) ?? { visits: 0, totalCents: 0 };
              const cars = vehiclesByCustomer.get(c.id) ?? [];
              return (
                <button
                  key={c.id}
                  onClick={() => setSelectedId(selectedId === c.id ? null : c.id)}
                  className={`flex w-full flex-col gap-3 px-5 py-4 text-left transition-colors hover:bg-milk-100/60 sm:flex-row sm:items-center sm:justify-between ${
                    selectedId === c.id ? 'bg-brand-50/50' : ''
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <span className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-milk-200 font-display text-sm font-bold text-ink-700">
                      {c.full_name.slice(0, 1).toUpperCase()}
                    </span>
                    <div>
                      <div className="text-sm font-semibold text-ink-950">{c.full_name}</div>
                      <div className="text-xs text-ink-400">{c.phone}</div>
                      {cars.length > 0 && (
                        <div className="mt-1 flex flex-wrap gap-1">
                          {cars.map((v) => (
                            <span
                              key={v.id}
                              className="inline-flex items-center gap-1 rounded-md bg-milk-100 px-1.5 py-0.5 text-[10px] text-ink-600"
                            >
                              <Car className="h-3 w-3" />
                              {v.make} {v.model}{v.plate ? ` · ${v.plate}` : ''}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-5 pl-14 sm:pl-0">
                    <div className="text-right">
                      <div className="text-sm font-semibold text-ink-950">{st.visits}</div>
                      <div className="text-[10px] uppercase tracking-wide text-ink-400">визитов</div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-semibold text-ink-950">{formatMoney(st.totalCents)}</div>
                      <div className="text-[10px] uppercase tracking-wide text-ink-400">всего</div>
                    </div>
                  </div>
                </button>
              );
            })}
            {filtered.length === 0 && (
              <div className="px-6 py-10 text-center text-sm text-ink-400">
                Ничего не найдено по запросу «{query}».
              </div>
            )}
          </div>

          {/* Detail drawer */}
          {selected && (
            <div className="fixed inset-0 z-50 flex justify-end">
              <div
                className="absolute inset-0 bg-ink-950/40 backdrop-blur-sm"
                onClick={() => setSelectedId(null)}
              />
              <aside className="relative z-10 flex h-full w-full max-w-lg flex-col overflow-y-auto bg-white shadow-2xl">
                <div className="sticky top-0 flex items-start justify-between border-b border-ink-100 bg-white/95 px-6 py-5 backdrop-blur">
                  <div className="flex items-center gap-4">
                    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-milk-200 font-display text-lg font-bold text-ink-700">
                      {selected.full_name.slice(0, 1).toUpperCase()}
                    </span>
                    <div>
                      <h2 className="font-display text-lg font-bold text-ink-950">{selected.full_name}</h2>
                      <p className="text-xs text-ink-400">
                        Клиент с {new Date(selected.created_at).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setSelectedId(null)}
                    className="rounded-lg p-1.5 text-ink-400 transition-colors hover:bg-milk-100 hover:text-ink-700"
                    aria-label="Закрыть"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <div className="flex-1 px-6 py-5">
                  {/* Contacts */}
                  <div className="grid gap-3 sm:grid-cols-2">
                    <a
                      href={`tel:${selected.phone}`}
                      className="card flex items-center gap-3 p-4 transition-shadow hover:shadow-lift"
                    >
                      <Phone className="h-4 w-4 flex-none text-brand-600" />
                      <div className="min-w-0">
                        <div className="text-[10px] uppercase tracking-wide text-ink-400">Телефон</div>
                        <div className="truncate text-sm font-medium text-ink-950">{selected.phone}</div>
                      </div>
                    </a>
                    <div className="card flex items-center gap-3 p-4">
                      <Mail className="h-4 w-4 flex-none text-brand-600" />
                      <div className="min-w-0">
                        <div className="text-[10px] uppercase tracking-wide text-ink-400">Email</div>
                        <div className="truncate text-sm font-medium text-ink-950">
                          {selected.email || '—'}
                        </div>
                      </div>
                    </div>
                  </div>
                  {selected.notes && (
                    <div className="card mt-3 flex items-start gap-3 p-4">
                      <StickyNotes className="mt-0.5 h-4 w-4 flex-none text-brand-600" />
                      <div>
                        <div className="text-[10px] uppercase tracking-wide text-ink-400">Заметка</div>
                        <div className="mt-0.5 whitespace-pre-line text-sm text-ink-800">{selected.notes}</div>
                      </div>
                    </div>
                  )}

                  {/* Stats */}
                  <div className="mt-5 grid grid-cols-2 gap-3">
                    <div className="card flex items-center gap-3 p-4">
                      <CalendarCheck className="h-4 w-4 text-brand-600" />
                      <div>
                        <div className="font-display text-xl font-bold text-ink-950">
                          {statsById.get(selected.id)?.visits ?? 0}
                        </div>
                        <div className="text-[10px] uppercase tracking-wide text-ink-400">визитов</div>
                      </div>
                    </div>
                    <div className="card flex items-center gap-3 p-4">
                      <CircleDollarSign className="h-4 w-4 text-brand-600" />
                      <div>
                        <div className="font-display text-xl font-bold text-ink-950">
                          {formatMoney(statsById.get(selected.id)?.totalCents ?? 0)}
                        </div>
                        <div className="text-[10px] uppercase tracking-wide text-ink-400">всего оплачено</div>
                      </div>
                    </div>
                  </div>

                  {/* Vehicles */}
                  <h3 className="mt-6 font-display text-sm font-semibold text-ink-950">Автомобили</h3>
                  <div className="mt-3 grid gap-2">
                    {(vehiclesByCustomer.get(selected.id) ?? []).map((v) => (
                      <div key={v.id} className="card flex items-center gap-3 p-4">
                        <Car className="h-4 w-4 flex-none text-brand-600" />
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-medium text-ink-950">
                            {v.make} {v.model}
                            {v.year ? ` · ${v.year}` : ''}
                          </div>
                          {v.plate && <div className="text-xs text-ink-400">Госномер: {v.plate}</div>}
                        </div>
                      </div>
                    ))}
                    {(vehiclesByCustomer.get(selected.id) ?? []).length === 0 && (
                      <p className="text-sm text-ink-400">Автомобили не указаны.</p>
                    )}
                  </div>

                  {/* Appointment history */}
                  <h3 className="mt-6 font-display text-sm font-semibold text-ink-950">
                    История записей
                  </h3>
                  <div className="mt-3 divide-y divide-ink-100 rounded-xl border border-ink-100">
                    {selectedAppointments.map((a) => (
                      <div key={a.id} className="flex items-center justify-between gap-3 px-4 py-3">
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-ink-950">
                            {a.service?.name ?? 'Услуга'}
                          </div>
                          <div className="text-xs text-ink-400">
                            {new Date(a.scheduled_at).toLocaleString('ru-RU', {
                              day: 'numeric',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                            {' · '}
                            {formatMoney(a.service?.price_cents ?? 0)}
                          </div>
                        </div>
                        <AppointmentStatusBadge status={a.status} />
                      </div>
                    ))}
                    {selectedAppointments.length === 0 && (
                      <p className="px-4 py-6 text-center text-sm text-ink-400">Записей ещё не было.</p>
                    )}
                  </div>
                </div>

                <div className="sticky bottom-0 border-t border-ink-100 bg-white px-6 py-4">
                  <button className="btn-secondary w-full justify-center" onClick={() => openEdit(selected)}>
                    <Pencil className="h-4 w-4" />
                    Редактировать клиента
                  </button>
                </div>
              </aside>
            </div>
          )}

          {/* Edit modal */}
          {editing && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <div className="absolute inset-0 bg-ink-950/40 backdrop-blur-sm" onClick={() => setEditing(null)} />
              <div className="relative z-10 w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-base font-semibold text-ink-950">Редактировать клиента</h3>
                  <button
                    onClick={() => setEditing(null)}
                    className="rounded-lg p-1.5 text-ink-400 hover:bg-milk-100 hover:text-ink-700"
                    aria-label="Закрыть"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
                <div className="mt-5 grid gap-3">
                  <label className="grid gap-1.5">
                    <span className="text-xs font-medium text-ink-600">Имя</span>
                    <input
                      className="rounded-xl border border-ink-100 px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
                      value={form.full_name}
                      onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                    />
                  </label>
                  <label className="grid gap-1.5">
                    <span className="text-xs font-medium text-ink-600">Телефон</span>
                    <input
                      className="rounded-xl border border-ink-100 px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    />
                  </label>
                  <label className="grid gap-1.5">
                    <span className="text-xs font-medium text-ink-600">Email</span>
                    <input
                      type="email"
                      className="rounded-xl border border-ink-100 px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                    />
                  </label>
                  <label className="grid gap-1.5">
                    <span className="text-xs font-medium text-ink-600">Заметка</span>
                    <textarea
                      rows={3}
                      className="resize-none rounded-xl border border-ink-100 px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
                      value={form.notes}
                      onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    />
                  </label>
                  {saveError && <p className="text-xs text-red-600">{saveError}</p>}
                </div>
                <div className="mt-5 flex gap-3">
                  <button className="btn-secondary flex-1 justify-center" onClick={() => setEditing(null)}>
                    Отмена
                  </button>
                  <button
                    className="btn-primary flex-1 justify-center disabled:opacity-50"
                    onClick={saveEdit}
                    disabled={saving || !form.full_name.trim() || !form.phone.trim()}
                  >
                    {saving ? 'Сохранение...' : 'Сохранить'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </>
  );
}
