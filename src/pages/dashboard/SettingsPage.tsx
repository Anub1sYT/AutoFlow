import { useEffect, useState, type FormEvent } from 'react';
import { Globe, Copy, Check, Save } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { PageHeader, Spinner, Badge } from '@/components/ui/Primitives';
import { useActiveBusiness, ensureSettings } from '@/pages/dashboard/DashboardShell';
import { useAuth } from '@/contexts/AuthContext';
import type { Business, BusinessSettings, Subscription } from '@/lib/database.types';

const DAY_LABELS = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
const ALL_DAYS = [1, 2, 3, 4, 5, 6, 0];

const typeLabels = {
  car_wash: 'Автомойка',
  service: 'Автосервис',
  detailing: 'Детейлинг',
} as const;

export function SettingsPage() {
  const business = useActiveBusiness();
  const { refreshBusinesses } = useAuth();
  const [profileForm, setProfileForm] = useState({
    name: '',
    description: '',
    city: '',
    address: '',
    phone: '',
  });
  const [settings, setSettings] = useState<BusinessSettings | null>(null);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!business) return;
    setLoading(true);
    (async () => {
      const [settingsRes, subRes] = await Promise.all([
        ensureSettings(business.id),
        supabase
          .from('subscriptions')
          .select('*')
          .eq('business_id', business.id)
          .maybeSingle(),
      ]);
      setSettings(settingsRes);
      setSubscription(subRes.data ?? null);
      setLoading(false);
    })();
  }, [business]);

  useEffect(() => {
    if (!business) return;
    setProfileForm({
      name: business.name,
      description: business.description,
      city: business.city,
      address: business.address,
      phone: business.phone,
    });
  }, [business]);

  if (!business) return null;
  if (loading || !settings) return <Spinner />;

  const publicUrl = `${window.location.origin}/business/${business.slug}`;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const saveBusiness = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const { error } = await supabase
      .from('businesses')
      .update({
        name: profileForm.name,
        description: profileForm.description,
        city: profileForm.city,
        address: profileForm.address,
        phone: profileForm.phone,
      })
      .eq('id', business.id);
    setSaving(false);
    if (!error) {
      await refreshBusinesses();
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    }
  };

  const saveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const { error } = await supabase
      .from('business_settings')
      .update({
        opening_time: settings.opening_time,
        closing_time: settings.closing_time,
        working_days: settings.working_days,
        slot_interval_min: settings.slot_interval_min,
        booking_lead_hours: settings.booking_lead_hours,
        currency: settings.currency,
        timezone: settings.timezone,
      })
      .eq('business_id', business.id);
    setSaving(false);
    if (!error) {
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    }
  };

  const toggleDay = (d: number) => {
    const days = settings.working_days.includes(d)
      ? settings.working_days.filter((x) => x !== d)
      : [...settings.working_days, d];
    setSettings({ ...settings, working_days: days });
  };

  return (
    <>
      <PageHeader
        title="Настройки компании"
        subtitle="Информация о компании, график работы и тариф"
        actions={
          saved ? (
            <Badge tone="success">
              <Check className="h-3.5 w-3.5" />
              Сохранено
            </Badge>
          ) : undefined
        }
      />

      {/* Public link */}
      <div className="card mb-6 p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <span className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-graphite-950 text-white">
              <Globe className="h-5 w-5" />
            </span>
            <div>
              <h3 className="font-semibold text-graphite-900">Адрес сайта компании</h3>
              <p className="mt-0.5 text-sm text-graphite-500">
                Поделитесь ссылкой с клиентами — запись доступна круглосуточно.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <code className="max-w-full truncate rounded-lg bg-graphite-100 px-3 py-2 text-xs text-graphite-700">
              {publicUrl}
            </code>
            <button className="btn-secondary flex-none px-3" onClick={copyLink} title="Скопировать">
              {copied ? <Check className="h-4 w-4 text-accent-600" /> : <Copy className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Company profile */}
        <form onSubmit={saveBusiness} className="card p-6">
          <h3 className="font-display text-base font-semibold text-graphite-900">О компании</h3>
          <div className="mt-5 space-y-4">
            <div>
              <label className="label">Название</label>
              <input
                className="input"
                required
                value={profileForm.name}
                onChange={(e) => setProfileForm((f) => ({ ...f, name: e.target.value }))}
              />
            </div>
            <div>
              <label className="label">Описание</label>
              <textarea
                className="input min-h-24 resize-none"
                placeholder="Расскажите клиентам, чем вы отличаетесь"
                value={profileForm.description}
                onChange={(e) => setProfileForm((f) => ({ ...f, description: e.target.value }))}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Город</label>
                <input
                  className="input"
                  value={profileForm.city}
                  onChange={(e) => setProfileForm((f) => ({ ...f, city: e.target.value }))}
                />
              </div>
              <div>
                <label className="label">Телефон</label>
                <input
                  className="input"
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm((f) => ({ ...f, phone: e.target.value }))}
                />
              </div>
            </div>
            <div>
              <label className="label">Адрес</label>
              <input
                className="input"
                value={profileForm.address}
                onChange={(e) => setProfileForm((f) => ({ ...f, address: e.target.value }))}
              />
            </div>
            <div className="flex items-center justify-between rounded-xl bg-graphite-50 px-4 py-3">
              <span className="text-sm text-graphite-500">Тип бизнеса</span>
              <span className="text-sm font-medium text-graphite-900">
                {typeLabels[business.business_type]}
              </span>
            </div>
            <button type="submit" className="btn-primary w-full" disabled={saving}>
              <Save className="h-4 w-4" />
              {saving ? 'Сохранение...' : 'Сохранить информацию'}
            </button>
          </div>
        </form>

        {/* Schedule + plan */}
        <div className="space-y-6">
          <form onSubmit={saveSettings} className="card p-6">
            <h3 className="font-display text-base font-semibold text-graphite-900">
              График и онлайн-запись
            </h3>
            <div className="mt-5 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Открытие</label>
                  <input
                    type="time"
                    className="input"
                    value={settings.opening_time}
                    onChange={(e) => setSettings({ ...settings, opening_time: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label">Закрытие</label>
                  <input
                    type="time"
                    className="input"
                    value={settings.closing_time}
                    onChange={(e) => setSettings({ ...settings, closing_time: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <label className="label">Рабочие дни</label>
                <div className="flex flex-wrap gap-1.5">
                  {ALL_DAYS.map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => toggleDay(d)}
                      className={`h-9 w-12 rounded-lg border text-xs font-medium transition-all duration-150 ${
                        settings.working_days.includes(d)
                          ? 'border-graphite-900 bg-graphite-900 text-white'
                          : 'border-graphite-200 bg-white text-graphite-500 hover:border-graphite-300'
                      }`}
                    >
                      {DAY_LABELS[d]}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Шаг слота, мин</label>
                  <input
                    type="number"
                    min="15"
                    step="15"
                    className="input"
                    value={settings.slot_interval_min}
                    onChange={(e) =>
                      setSettings({ ...settings, slot_interval_min: parseInt(e.target.value, 10) || 60 })
                    }
                  />
                </div>
                <div>
                  <label className="label">Мин. запас до записи, ч</label>
                  <input
                    type="number"
                    min="0"
                    className="input"
                    value={settings.booking_lead_hours}
                    onChange={(e) =>
                      setSettings({ ...settings, booking_lead_hours: parseInt(e.target.value, 10) || 0 })
                    }
                  />
                </div>
              </div>
              <button type="submit" className="btn-primary w-full" disabled={saving}>
                <Save className="h-4 w-4" />
                {saving ? 'Сохранение...' : 'Сохранить график'}
              </button>
            </div>
          </form>

          <div className="card p-6">
            <h3 className="font-display text-base font-semibold text-graphite-900">Тариф</h3>
            <div className="mt-4 flex items-center justify-between rounded-xl bg-graphite-50 px-4 py-3">
              <div>
                <div className="text-sm font-medium text-graphite-900 capitalize">
                  {subscription?.plan ?? 'free'}
                </div>
                <div className="text-xs text-graphite-400">
                  {subscription?.status === 'active'
                    ? 'Активна'
                    : subscription?.status === 'trialing'
                      ? 'Пробный период'
                      : 'Текущий план'}
                </div>
              </div>
              <Badge tone={subscription?.plan === 'free' ? 'neutral' : 'success'}>
                {subscription?.plan === 'free' ? 'Бесплатно' : 'Платный тариф'}
              </Badge>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-graphite-400">
              Управление тарифами и оплатой доступно администраторам платформы.
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
