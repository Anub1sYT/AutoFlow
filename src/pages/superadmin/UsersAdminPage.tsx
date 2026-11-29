import { useEffect, useState } from 'react';
import { Users, Search } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { PageHeader, Badge, EmptyState, Spinner } from '@/components/ui/Primitives';
import type { Profile, BusinessMember, Business } from '@/lib/database.types';

interface UserRow extends Profile {
  memberships: { business: Pick<Business, 'name' | 'slug'> | null; member_role: string }[];
}

const roleLabels: Record<Profile['role'], { label: string; tone: 'info' | 'success' | 'neutral' }> = {
  super_admin: { label: 'Администратор платформы', tone: 'info' },
  business_owner: { label: 'Владелец бизнеса', tone: 'success' },
  customer: { label: 'Клиент', tone: 'neutral' },
};

export function UsersAdminPage() {
  const [rows, setRows] = useState<UserRow[] | null>(null);
  const [query, setQuery] = useState('');

  useEffect(() => {
    (async () => {
      const [profilesRes, membersRes] = await Promise.all([
        supabase.from('profiles').select('*').order('created_at', { ascending: false }),
        supabase.from('business_members').select('user_id, member_role, business:businesses(name, slug)'),
      ]);
      const membersByUser = new Map<string, { business: { name: string; slug: string } | null; member_role: string }[]>();
      for (const m of (membersRes.data ?? []) as unknown as {
        user_id: string;
        member_role: string;
        business: { name: string; slug: string } | null;
      }[]) {
        const list = membersByUser.get(m.user_id) ?? [];
        list.push({ business: m.business, member_role: m.member_role });
        membersByUser.set(m.user_id, list);
      }
      setRows(
        (profilesRes.data ?? []).map((p) => ({
          ...p,
          memberships: membersByUser.get(p.id) ?? [],
        }))
      );
    })();
  }, []);

  if (!rows) return <Spinner />;

  const filtered = rows.filter(
    (r) =>
      r.email.toLowerCase().includes(query.toLowerCase()) ||
      r.full_name.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <>
      <PageHeader title="Пользователи" subtitle="Все аккаунты платформы AutoFlow" />
      <div className="relative mb-6 max-w-sm">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-graphite-400" />
        <input
          className="input pl-10"
          placeholder="Поиск по имени или email"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" />}
          title="Пользователи не найдены"
          description="Здесь появятся все зарегистрированные пользователи платформы."
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-graphite-100 bg-graphite-50/60 text-left text-xs font-medium uppercase tracking-wide text-graphite-400">
                  <th className="px-6 py-3.5">Пользователь</th>
                  <th className="px-6 py-3.5">Роль</th>
                  <th className="px-6 py-3.5">Компании</th>
                  <th className="px-6 py-3.5">Регистрация</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-graphite-100">
                {filtered.map((u) => (
                  <tr key={u.id} className="transition-colors hover:bg-graphite-50/50">
                    <td className="px-6 py-4">
                      <div className="font-medium text-graphite-900">
                        {u.full_name || 'Без имени'}
                      </div>
                      <div className="text-xs text-graphite-400">{u.email}</div>
                    </td>
                    <td className="px-6 py-4">
                      <Badge tone={roleLabels[u.role].tone}>{roleLabels[u.role].label}</Badge>
                    </td>
                    <td className="px-6 py-4 text-graphite-600">
                      {u.memberships.length === 0
                        ? '—'
                        : u.memberships
                            .map((m) => m.business?.name ?? '—')
                            .join(', ')}
                    </td>
                    <td className="px-6 py-4 text-graphite-500">
                      {new Date(u.created_at).toLocaleDateString('ru-RU')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}
