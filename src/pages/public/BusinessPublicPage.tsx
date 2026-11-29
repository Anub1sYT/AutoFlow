import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Waves,
  MapPin,
  Phone,
  Clock,
  CalendarCheck,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  Car,
  Wrench,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Business, Service, BusinessSettings } from '@/lib/database.types';
import { Badge, EmptyState } from '@/components/ui/Primitives';

const typeLabels = {
  car_wash: { label: 'Автомойка', icon: Car },
  service: { label: 'Автосервис', icon: Wrench },
  detailing: { label: 'Детейлинг-центр', icon: Sparkles },
} as const;

const DAY_LABELS = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];

export function BusinessPublicPage() {
  const { slug } = useParams<{ slug: string }>();
  const [business, setBusiness] = useState<Business | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [settings, setSettings] = useState<BusinessSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!slug) return;
    (async () => {
      const { data: biz } = await supabase
        .from('businesses')
        .select('*')
        .eq('slug', slug)
        .eq('status', 'active')
        .maybeSingle();
      if (!biz) {
        setNotFound(true);
        setLoading(false);
        return;
      }
      const [svcRes, setRes] = await Promise.all([
        supabase
          .from('services')
          .select('*')
          .eq('business_id', biz.id)
          .eq('is_active', true)
          .order('price_cents', { ascending: true }),
        supabase.from('business_settings').select('*').eq('business_id', biz.id).maybeSingle(),
      ]);
      setBusiness(biz);
      setServices(svcRes.data ?? []);
      setSettings(setRes.data ?? null);
      setLoading(false);
    })();
  }, [slug]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-graphite-200 border-t-graphite-900" />
      </div>
    );
  }

  if (notFound || !business) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-graphite-50 px-4">
        <div className="card max-w-md p-10 text-center">
          <Waves className="mx-auto h-10 w-10 text-graphite-300" />
          <h1 className="mt-4 font-display text-2xl font-semibold text-graphite-950">
            Компания не найдена
          </h1>
          <p className="mt-2 text-sm text-graphite-500">
            Проверьте ссылку — возможно, она устарела или компания временно недоступна.
          </p>
          <Link to="/" className="btn-primary mt-6 w-full">
            На главную AutoFlow
          </Link>
        </div>
      </div>
    );
  }

  const typeMeta = typeLabels[business.business_type];
  const workingDays = (settings?.working_days as number[] | undefined) ?? [1, 2, 3, 4, 5, 6];

  return (
    <div className="min-h-screen bg-white">
      {/* Public nav */}
      <header className="border-b border-graphite-100">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2 text-graphite-400 transition-colors hover:text-graphite-900">
            <Waves className="h-4 w-4" />
            <span className="text-xs font-medium">AutoFlow</span>
          </Link>
          <a href="#booking" className="btn-primary px-4 py-2 text-xs">
            Записаться онлайн
          </a>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden bg-graphite-950">
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(70% 80% at 80% 0%, rgba(31,169,107,0.18) 0%, rgba(13,14,18,0) 65%)',
          }}
        />
        <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <div className="max-w-2xl animate-fade-up">
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-graphite-950">
                <typeMeta.icon className="h-6 w-6" />
              </span>
              <Badge tone="success">
                <span className="h-1.5 w-1.5 rounded-full bg-accent-500" />
                Онлайн-запись открыта
              </Badge>
            </div>
            <h1 className="mt-6 font-display text-4xl font-semibold tracking-tight text-white sm:text-5xl">
              {business.name}
            </h1>
            <p className="mt-2 text-sm font-medium text-accent-300">{typeMeta.label}</p>
            {business.description && (
              <p className="mt-4 max-w-xl leading-relaxed text-graphite-300">
                {business.description}
              </p>
            )}
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <a
                href="#booking"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-semibold text-graphite-950 transition-all duration-200 hover:bg-graphite-100 active:scale-[0.98]"
              >
                <CalendarCheck className="h-4 w-4" />
                Выбрать время
              </a>
              {business.phone && (
                <a
                  href={`tel:${business.phone.replace(/[^+\d]/g, '')}`}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10"
                >
                  <Phone className="h-4 w-4" />
                  {business.phone}
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Info strip */}
      <section className="border-b border-graphite-100 bg-graphite-50/60">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 sm:grid-cols-3 sm:px-6">
          {business.address && (
            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-4 w-4 flex-none text-graphite-400" />
              <div>
                <div className="text-xs font-medium uppercase tracking-wide text-graphite-400">
                  Адрес
                </div>
                <div className="mt-0.5 text-sm text-graphite-800">
                  {business.address}
                  {business.city ? `, ${business.city}` : ''}
                </div>
              </div>
            </div>
          )}
          <div className="flex items-start gap-3">
            <Clock className="mt-0.5 h-4 w-4 flex-none text-graphite-400" />
            <div>
              <div className="text-xs font-medium uppercase tracking-wide text-graphite-400">
                Часы работы
              </div>
              <div className="mt-0.5 text-sm text-graphite-800">
                {settings
                  ? `${settings.opening_time}–${settings.closing_time}`
                  : 'По договорённости'}
              </div>
              <div className="mt-1 flex gap-1">
                {DAY_LABELS.map((d, i) => (
                  <span
                    key={d}
                    className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                      workingDays.includes(i)
                        ? 'bg-graphite-900 text-white'
                        : 'bg-graphite-100 text-graphite-400'
                    }`}
                  >
                    {d}
                  </span>
                ))}
              </div>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-4 w-4 flex-none text-graphite-400" />
            <div>
              <div className="text-xs font-medium uppercase tracking-wide text-graphite-400">
                Гарантия качества
              </div>
              <div className="mt-0.5 text-sm text-graphite-800">
                Подтверждённый партнёр AutoFlow
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Services + booking */}
      <section id="booking" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-5">
          <div className="lg:col-span-3">
            <h2 className="font-display text-2xl font-semibold tracking-tight text-graphite-950">
              Услуги и цены
            </h2>
            {services.length === 0 ? (
              <div className="mt-6">
                <EmptyState
                  icon={<Sparkles className="h-6 w-6" />}
                  title="Услуги скоро появятся"
                  description="Компания ещё заполняет прайс-лист. Загляните позже или позвоните нам."
                />
              </div>
            ) : (
              <div className="mt-6 divide-y divide-graphite-100">
                {services.map((s) => (
                  <a
                    key={s.id}
                    href={`#booking/${s.id}`}
                    className="group flex items-center justify-between gap-4 py-4 transition-colors"
                  >
                    <div>
                      <div className="flex items-center gap-2 font-medium text-graphite-900">
                        {s.name}
                        <ArrowRight className="h-3.5 w-3.5 text-graphite-300 transition-transform duration-200 group-hover:translate-x-1 group-hover:text-graphite-900" />
                      </div>
                      {s.description && (
                        <p className="mt-0.5 text-sm text-graphite-500">{s.description}</p>
                      )}
                      <p className="mt-0.5 text-xs text-graphite-400">{s.duration_min} мин</p>
                    </div>
                    <span className="font-display text-lg font-semibold text-graphite-950">
                      {(s.price_cents / 100).toLocaleString('ru-RU')} ₽
                    </span>
                  </a>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-2">
            <div className="card sticky top-24 p-6">
              <h3 className="font-display text-base font-semibold text-graphite-900">
                Онлайн-запись
              </h3>
              <p className="mt-1 text-sm text-graphite-500">
                Выберите услугу и удобное время — подтверждение придёт моментально.
              </p>
              <ol className="mt-5 space-y-4">
                {[
                  'Выберите услугу из прайс-листа',
                  'Укажите автомобиль и контакты',
                  'Забронируйте свободный слот',
                ].map((step, i) => (
                  <li key={step} className="flex gap-3 text-sm text-graphite-600">
                    <span className="flex h-6 w-6 flex-none items-center justify-center rounded-full bg-graphite-950 text-[11px] font-semibold text-white">
                      {i + 1}
                    </span>
                    {step}
                  </li>
                ))}
              </ol>
              <a href="#booking-list" className="btn-primary mt-6 w-full">
                <CheckCircle2 className="h-4 w-4" />
                Перейти к записи
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Booking widget anchor: full flow lives on /booking */}
      <section id="booking-list" className="border-t border-graphite-100 bg-graphite-50/60">
        <div className="mx-auto max-w-6xl px-4 py-16 text-center sm:px-6">
          <h2 className="font-display text-2xl font-semibold tracking-tight text-graphite-950">
            Готовы записаться?
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-graphite-500">
            Онлайн-запись занимает меньше минуты.
          </p>
          <Link to={`/business/${business.slug}/booking`} className="btn-primary mt-6 px-8 py-3">
            Открыть онлайн-запись
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <footer className="bg-graphite-950 py-10 text-center text-xs text-graphite-500">
        <div className="mx-auto max-w-6xl px-4">
          © {new Date().getFullYear()} {business.name}
          <span className="mx-2">·</span>
          <Link to="/" className="transition-colors hover:text-white">
            Работает на платформе AutoFlow
          </Link>
        </div>
      </footer>
    </div>
  );
}
