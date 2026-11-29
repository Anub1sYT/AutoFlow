import { useEffect, useState, type FormEvent } from 'react';
import { Sparkles, Plus, Pencil, Trash2, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { PageHeader, EmptyState, Spinner, Badge } from '@/components/ui/Primitives';
import { useActiveBusiness } from '@/pages/dashboard/DashboardShell';
import type { Service } from '@/lib/database.types';

interface ServiceFormState {
  id: string | null;
  name: string;
  description: string;
  price: string;
  duration_min: string;
  is_active: boolean;
}

const emptyForm: ServiceFormState = {
  id: null,
  name: '',
  description: '',
  price: '',
  duration_min: '60',
  is_active: true,
};

export function ServicesPage() {
  const business = useActiveBusiness();
  const [services, setServices] = useState<Service[] | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<ServiceFormState>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    if (!business) return;
    const res = await supabase
      .from('services')
      .select('*')
      .eq('business_id', business.id)
      .order('created_at', { ascending: false });
    setServices(res.data ?? []);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [business?.id]);

  const openCreate = () => {
    setForm(emptyForm);
    setError(null);
    setModalOpen(true);
  };

  const openEdit = (s: Service) => {
    setForm({
      id: s.id,
      name: s.name,
      description: s.description,
      price: (s.price_cents / 100).toString(),
      duration_min: String(s.duration_min),
      is_active: s.is_active,
    });
    setError(null);
    setModalOpen(true);
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!business) return;
    setSaving(true);
    setError(null);
    const payload = {
      name: form.name,
      description: form.description,
      price_cents: Math.round(parseFloat(form.price || '0') * 100),
      duration_min: parseInt(form.duration_min, 10) || 60,
      is_active: form.is_active,
      business_id: business.id,
    };
    const res = form.id
      ? await supabase.from('services').update(payload).eq('id', form.id)
      : await supabase.from('services').insert(payload);
    setSaving(false);
    if (res.error) {
      setError('Не удалось сохранить услугу. Проверьте поля и попробуйте снова.');
      return;
    }
    setModalOpen(false);
    await load();
  };

  const remove = async (id: string) => {
    await supabase.from('services').delete().eq('id', id);
    await load();
  };

  if (!business) return null;
  if (!services) return <Spinner />;

  return (
    <>
      <PageHeader
        title="Услуги"
        subtitle="Прайс-лист вашей компании — его видят клиенты при записи"
        actions={
          <button className="btn-primary" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Добавить услугу
          </button>
        }
      />

      {services.length === 0 ? (
        <EmptyState
          icon={<Sparkles className="h-6 w-6" />}
          title="Услуг пока нет"
          description="Добавьте первую услугу — моику, полировку, замену масла — чтобы клиенты могли записываться."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((s) => (
            <div
              key={s.id}
              className="card group flex flex-col p-5 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg"
            >
              <div className="flex items-start justify-between">
                <h3 className="font-semibold text-graphite-900">{s.name}</h3>
                <Badge tone={s.is_active ? 'success' : 'neutral'}>
                  {s.is_active ? 'Активна' : 'Скрыта'}
                </Badge>
              </div>
              {s.description && (
                <p className="mt-2 flex-1 text-sm text-graphite-500">{s.description}</p>
              )}
              <div className="mt-4 flex items-baseline gap-2">
                <span className="font-display text-xl font-semibold text-graphite-950">
                  {(s.price_cents / 100).toLocaleString('ru-RU')} ₽
                </span>
                <span className="text-xs text-graphite-400">· {s.duration_min} мин</span>
              </div>
              <div className="mt-4 flex gap-2 border-t border-graphite-100 pt-4">
                <button className="btn-ghost text-xs" onClick={() => openEdit(s)}>
                  <Pencil className="h-3.5 w-3.5" />
                  Изменить
                </button>
                <button
                  className="btn-ghost text-xs text-red-600 hover:bg-red-50"
                  onClick={() => remove(s.id)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Удалить
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
          <div
            className="absolute inset-0 bg-graphite-950/50 backdrop-blur-sm animate-fade-in"
            onClick={() => setModalOpen(false)}
          />
          <div className="relative w-full max-w-lg rounded-t-3xl bg-white p-6 shadow-2xl animate-scale-in sm:rounded-3xl sm:p-8">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-graphite-950">
                {form.id ? 'Изменить услугу' : 'Новая услуга'}
              </h2>
              <button className="btn-ghost" onClick={() => setModalOpen(false)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={onSubmit} className="mt-6 space-y-4">
              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {error}
                </div>
              )}
              <div>
                <label className="label">Название</label>
                <input
                  className="input"
                  required
                  placeholder="Комплексная мойка"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                />
              </div>
              <div>
                <label className="label">Описание</label>
                <textarea
                  className="input min-h-20 resize-none"
                  placeholder="Что входит в услугу"
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Цена, ₽</label>
                  <input
                    className="input"
                    type="number"
                    min="0"
                    step="1"
                    required
                    placeholder="1500"
                    value={form.price}
                    onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="label">Длительность, мин</label>
                  <input
                    className="input"
                    type="number"
                    min="5"
                    step="5"
                    required
                    value={form.duration_min}
                    onChange={(e) => setForm((f) => ({ ...f, duration_min: e.target.value }))}
                  />
                </div>
              </div>
              <label className="flex items-center gap-3 rounded-xl border border-graphite-200 px-4 py-3">
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-graphite-300 text-graphite-900 focus:ring-graphite-900"
                  checked={form.is_active}
                  onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))}
                />
                <span className="text-sm text-graphite-700">
                  Показывать услугу на сайте и в записи
                </span>
              </label>
              <div className="flex gap-3 pt-2">
                <button type="button" className="btn-secondary flex-1" onClick={() => setModalOpen(false)}>
                  Отмена
                </button>
                <button type="submit" className="btn-primary flex-1" disabled={saving}>
                  {saving ? 'Сохранение...' : 'Сохранить'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
