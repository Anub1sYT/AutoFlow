import { useEffect, useState } from 'react';
import { Building2, Search, ExternalLink, ShieldCheck, ShieldOff, CheckCircle2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { PageHeader, Badge, EmptyState, Spinner } from '@/components/ui/Primitives';
import type { Business, Profile, Subscription } from '@/lib/database.types';

interface BusinessRow extends Business {
  owner: Pick<Profile, 'email' | 'full_name'> | null;
  subscription: Pick<Subscription, 'plan' | 'status'> | null;
  appointments_count: number;
}

const typeLabels = {
  car_wash: 'Автомойка',
  service: 'Автосервис',
  detailing: 'Детейлинг',
} as const;

export function BusinessesAdminPage() {
  const [rows, setRows] = useState<BusinessRow[] | null>(null);
  const [query, setQuery] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = async () => {
    const [bizRes, profilesRes, subsRes, apptRes] = await Promise.all([
      supabase.from('businesses').select('*').order('created_at', { ascending: false }),
      supabase.from('profiles').select('id, email, full_name'),
      supabase.from('subscriptions').select('business_id, plan, status'),
      supabase.from('appointments').select('business_id'),
    ]);
    if (bizRes.error) {
      setRows([]);
      return;
    }
    const profiles = new Map((profilesRes.data ?? []).map((p) => [p.id, p]));
    const subs = new Map((subsRes.data ?? []).map((s) => [s.business_id, s]));
    const counts = new Map<string, number>();
    for (const a of apptRes.data ?? [])
      counts.set(a.business_id, (counts.get(a.business_id) ?? 0) + 1);

    setRows(
      (bizRes.data ?? []).map((b) => ({
        ...b,
        owner: profiles.get(b.owner_id) ?? null,
        subscription: subs.get(b.id) ?? null,
        appointments_count: counts.get(b.id) ?? 0,
      }))
    );
  };

  useEffect(() => {
    load();
  }, []);

  const setStatus = async (id: string, status: Business['status']) => {
    setBusyId(id);
    const { error } = await supabase.from('businesses').update({ status }).eq('id', id);
    if (!error) await load();
    setBusyId(null);
  };

  if (!rows) return <Spinner />;

  const filtered = rows.filter(
    (r) =>
      r.name.toLowerCase().includes(query.toLowerCase()) ||
      r.city.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <>
      <PageHeader
        title="Компании"
        subtitle="Все компании, подключённые к платформе"
      />
      <div className="relative mb-6 max-w-sm">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-graphite-400" />
        <input
          className="input pl-10"
          placeholder="Поиск по названию или городу"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Building2 className="h-6 w-6" />}
          title="Компаний не найдено"
          description="Компании появятся здесь после регистрации владельцев бизнеса."
        />
      ) : (
        <div className="grid gap-4">
          {filtered.map((row) => (
            <div key={row.id} className="card p-5 transition-shadow hover:shadow-lg">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex items-start gap-4">
                  <span className="flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-graphite-950 text-white">
                    <Building2 className="h-5 w-5" />
                  </span>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-graphite-900">{row.name}</span>
                      <Badge
                        tone={
                          row.status === 'active'
                            ? 'success'
                            : row.status === 'pending'
                              ? 'warning'
                              : 'danger'
                        }
                      >
                        {row.status === 'active'
                          ? 'Активна'
                          : row.status === 'pending'
                            ? 'На модерации'
                            : 'Приостановлена'}
                      </Badge>
                    </div>
                    <div className="mt-1 text-sm text-graphite-500">
                      {typeLabels[row.business_type]} · {row.city || '—'} · /{row.slug}
                    </div>
                    <div className="mt-1 text-xs text-graphite-400">
                      Владелец: {row.owner?.full_name || row.owner?.email || '—'} · Записей:{' '}
                      {row.appointments_count} · Тариф: {row.subscription?.plan ?? 'free'}
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={`/business/${row.slug}`}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-secondary text-xs"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Открыть сайт
                  </a>
                  {row.status !== 'active' && (
                    <button
                      className="btn-secondary text-xs"
                      disabled={busyId === row.id}
                      onClick={() => setStatus(row.id, 'active')}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-accent-600" />
                      Активировать
                    </button>
                  )}
                  {row.status !== 'suspended' && (
                    <button
                      className="btn-secondary text-xs"
                      disabled={busyId === row.id}
                      onClick={() => setStatus(row.id, 'suspended')}
                    >
                      <ShieldOff className="h-3.5 w-3.5 text-red-500" />
                      Приостановить
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      <div className="mt-6 flex items-center gap-2 text-xs text-graphite-400">
        <ShieldCheck className="h-4 w-4" />
        Изменения статуса применяются к публичной странице компании мгновенно.
      </div>
    </>
  );
}
