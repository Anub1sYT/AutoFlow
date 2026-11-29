import { useEffect, useState } from 'react';
import { CreditCard } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { PageHeader, Badge, EmptyState, Spinner, StatCard } from '@/components/ui/Primitives';
import type { Subscription, Business } from '@/lib/database.types';
import type { BadgeTone } from '@/components/ui/Primitives';

interface SubRow extends Subscription {
  business: Pick<Business, 'name' | 'slug'> | null;
}

const planLabels: Record<Subscription['plan'], string> = {
  free: 'Free',
  basic: 'Basic',
  pro: 'Pro',
  enterprise: 'Enterprise',
};

const statusMeta: Record<Subscription['status'], { label: string; tone: BadgeTone }> = {
  trialing: { label: 'Пробный период', tone: 'info' },
  active: { label: 'Активна', tone: 'success' },
  past_due: { label: 'Просрочена', tone: 'warning' },
  canceled: { label: 'Отменена', tone: 'danger' },
};

export function SubscriptionsAdminPage() {
  const [rows, setRows] = useState<SubRow[] | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);

  const load = async () => {
    const res = await supabase
      .from('subscriptions')
      .select('*, business:businesses(name, slug)')
      .order('created_at', { ascending: false });
    setRows((res.data ?? []) as unknown as SubRow[]);
  };

  useEffect(() => {
    load();
  }, []);

  const updatePlan = async (id: string, plan: Subscription['plan']) => {
    setSavingId(id);
    const { error } = await supabase.from('subscriptions').update({ plan }).eq('id', id);
    if (!error) await load();
    setSavingId(null);
  };

  if (!rows) return <Spinner />;

  const activeCount = rows.filter((r) => r.status === 'active' || r.status === 'trialing').length;
  const paidCount = rows.filter((r) => r.plan !== 'free').length;

  return (
    <>
      <PageHeader title="Подписки" subtitle="Тарифы и состояние оплаты компаний" />
      <div className="grid gap-5 sm:grid-cols-3">
        <StatCard label="Всего подписок" value={rows.length} icon={<CreditCard className="h-5 w-5" />} />
        <StatCard label="Активных" value={activeCount} />
        <StatCard label="Платных тарифов" value={paidCount} />
      </div>

      <div className="mt-8">
        {rows.length === 0 ? (
          <EmptyState
            icon={<CreditCard className="h-6 w-6" />}
            title="Подписок пока нет"
            description="Подписка создаётся автоматически при подключении компании."
          />
        ) : (
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-graphite-100 bg-graphite-50/60 text-left text-xs font-medium uppercase tracking-wide text-graphite-400">
                    <th className="px-6 py-3.5">Компания</th>
                    <th className="px-6 py-3.5">Статус</th>
                    <th className="px-6 py-3.5">Тариф</th>
                    <th className="px-6 py-3.5">Оплачено до</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-graphite-100">
                  {rows.map((r) => (
                    <tr key={r.id} className="transition-colors hover:bg-graphite-50/50">
                      <td className="px-6 py-4 font-medium text-graphite-900">
                        {r.business?.name ?? '—'}
                      </td>
                      <td className="px-6 py-4">
                        <Badge tone={statusMeta[r.status].tone}>{statusMeta[r.status].label}</Badge>
                      </td>
                      <td className="px-6 py-4">
                        <select
                          value={r.plan}
                          disabled={savingId === r.id}
                          onChange={(e) => updatePlan(r.id, e.target.value as Subscription['plan'])}
                          className="rounded-lg border border-graphite-200 bg-white px-3 py-1.5 text-sm font-medium text-graphite-800 focus:outline-none focus:ring-2 focus:ring-graphite-900/80"
                        >
                          {(Object.keys(planLabels) as Subscription['plan'][]).map((p) => (
                            <option key={p} value={p}>
                              {planLabels[p]}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-6 py-4 text-graphite-500">
                        {r.current_period_end
                          ? new Date(r.current_period_end).toLocaleDateString('ru-RU')
                          : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
