import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Waves,
  ArrowLeft,
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  Car,
  User,
  Clock,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Business, Service, BusinessSettings } from '@/lib/database.types';

interface BookingForm {
  fullName: string;
  phone: string;
  make: string;
  model: string;
  plate: string;
}

interface SlotRow {
  slot_time: string;
  available: boolean;
}

const DAY_LABELS = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
const ERROR_MESSAGES: Record<string, string> = {
  SLOT_TAKEN: 'Это время только что заняли. Выберите другое.',
  TOO_SOON: 'Это время уже прошло или слишком близко. Выберите другое.',
  OUTSIDE_WORKING_HOURS: 'Это время вне рабочих часов. Выберите другое.',
  RATE_LIMITED: 'Слишком много запросов. Подождите немного и попробуйте снова.',
  INVALID_PHONE: 'Проверьте номер телефона.',
  BUSINESS_NOT_AVAILABLE: 'Компания временно не принимает записи.',
};

export function BookingPage() {
  const { slug } = useParams<{ slug: string }>();
  const [business, setBusiness] = useState<Business | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [settings, setSettings] = useState<BusinessSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [slots, setSlots] = useState<SlotRow[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [serviceId, setServiceId] = useState<string | null>(null);
  const [dateOffset, setDateOffset] = useState(0);
  const [slot, setSlot] = useState<string | null>(null);
  const [form, setForm] = useState<BookingForm>({
    fullName: '',
    phone: '',
    make: '',
    model: '',
    plate: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [doneId, setDoneId] = useState<string | null>(null);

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
        setFailed(true);
        setLoading(false);
        return;
      }
      const [svcRes, setRes] = await Promise.all([
        supabase
          .from('services')
          .select('*')
          .eq('business_id', biz.id)
          .eq('is_active', true)
          .order('price_cents'),
        supabase.from('business_settings').select('*').eq('business_id', biz.id).maybeSingle(),
      ]);
      setBusiness(biz);
      setServices(svcRes.data ?? []);
      setSettings(setRes.data ?? null);
      setLoading(false);
    })();
  }, [slug]);

  // Server-computed availability for the selected day (no client-side slot math)
  useEffect(() => {
    if (!business || !selectedService) {
      setSlots([]);
      return;
    }
    let cancelled = false;
    (async () => {
      setSlotsLoading(true);
      const day = dates[dateOffset];
      const iso = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
      const { data, error } = await supabase.rpc('get_available_slots', {
        p_business: business.id,
        p_service: selectedService.id,
        p_date: iso,
      });
      if (cancelled) return;
      if (!error) setSlots((data as unknown as SlotRow[]) ?? []);
      else setSlots([]);
      setSlotsLoading(false);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [business?.id, serviceId, dateOffset]);

  const selectedService = services.find((s) => s.id === serviceId) ?? null;

  const dates = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() + i);
      return d;
    });
  }, []);

  const isWorkingDay = (d: Date) => {
    const days = (settings?.working_days as number[] | undefined) ?? [1, 2, 3, 4, 5, 6];
    return days.includes(d.getDay());
  };

  const submit = async () => {
    if (!business || !selectedService || !slot) return;
    setSubmitting(true);
    setError(null);
    try {
      const day = dates[dateOffset];
      const iso = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
      const res = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/public-booking`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          },
          body: JSON.stringify({
            businessId: business.id,
            serviceId: selectedService.id,
            date: iso,
            time: slot,
            fullName: form.fullName,
            phone: form.phone,
            make: form.make,
            model: form.model,
            plate: form.plate,
          }),
        }
      );
      const payload = await res.json().catch(() => null);
      if (!res.ok || !payload?.appointmentId) {
        const code = payload?.error ?? 'INTERNAL';
        if (code === 'SLOT_TAKEN' || code === 'TOO_SOON') {
          setStep(2);
          setSlot(null);
        }
        setError(ERROR_MESSAGES[code] ?? 'Не удалось создать запись. Попробуйте ещё раз или позвоните компании.');
        return;
      }
      setDoneId(payload.appointmentId as string);
    } catch {
      setError('Не удалось создать запись. Попробуйте ещё раз или позвоните компании.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-graphite-200 border-t-graphite-900" />
      </div>
    );
  }

  if (failed || !business) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-graphite-50 px-4">
        <div className="card max-w-md p-10 text-center">
          <h1 className="font-display text-2xl font-semibold text-graphite-950">
            Запись недоступна
          </h1>
          <p className="mt-2 text-sm text-graphite-500">
            Компания не найдена или временно не принимает записи.
          </p>
          <Link to="/" className="btn-primary mt-6 w-full">
            На главную AutoFlow
          </Link>
        </div>
      </div>
    );
  }

  // Success screen
  if (doneId) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-graphite-50 px-4">
        <div className="card w-full max-w-md p-10 text-center animate-scale-in">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-accent-50 text-accent-600">
            <CheckCircle2 className="h-7 w-7" />
          </span>
          <h1 className="mt-5 font-display text-2xl font-semibold text-graphite-950">
            Запись создана
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-graphite-500">
            {business.name} подтвердит время. Мы ждём вас{' '}
            {dates[dateOffset].toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })} в{' '}
            {slot}.
          </p>
          <Link to={`/business/${business.slug}`} className="btn-primary mt-6 w-full">
            Вернуться на страницу компании
          </Link>
        </div>
      </div>
    );
  }

  const canNext =
    step === 1
      ? Boolean(serviceId)
      : step === 2
        ? Boolean(slot)
        : form.fullName.trim() && form.phone.trim();

  return (
    <div className="min-h-screen bg-graphite-50">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-graphite-100 bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-4 sm:px-6">
          <Link
            to={`/business/${business.slug}`}
            className="btn-ghost px-2 text-sm text-graphite-600"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">{business.name}</span>
          </Link>
          <div className="flex items-center gap-2">
            <Waves className="h-4 w-4 text-graphite-400" />
            <span className="text-xs text-graphite-400">Онлайн-запись AutoFlow</span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-graphite-950">
          Записаться в {business.name}
        </h1>

        {/* Stepper */}
        <div className="mt-6 flex items-center gap-2">
          {[
            { n: 1, label: 'Услуга' },
            { n: 2, label: 'Время' },
            { n: 3, label: 'Контакты' },
          ].map(({ n, label }, i) => (
            <div key={n} className="flex flex-1 items-center gap-2">
              <div className="flex flex-1 items-center gap-2">
                <span
                  className={`flex h-7 w-7 flex-none items-center justify-center rounded-full text-xs font-semibold transition-colors duration-200 ${
                    step > n
                      ? 'bg-accent-600 text-white'
                      : step === n
                        ? 'bg-graphite-950 text-white'
                        : 'bg-graphite-100 text-graphite-400'
                  }`}
                >
                  {step > n ? <CheckCircle2 className="h-4 w-4" /> : n}
                </span>
                <span
                  className={`hidden text-xs font-medium sm:block ${
                    step >= n ? 'text-graphite-900' : 'text-graphite-400'
                  }`}
                >
                  {label}
                </span>
              </div>
              {i < 2 && <div className="h-px flex-1 bg-graphite-200" />}
            </div>
          ))}
        </div>

        <div className="card mt-6 p-6 sm:p-8">
          {step === 1 && (
            <div className="animate-fade-up">
              <h2 className="font-display text-base font-semibold text-graphite-900">
                Выберите услугу
              </h2>
              {services.length === 0 ? (
                <p className="mt-4 text-sm text-graphite-500">
                  Прайс-лист пока пуст. Позвоните компании, чтобы записаться.
                </p>
              ) : (
                <div className="mt-4 grid gap-2.5">
                  {services.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => setServiceId(s.id)}
                      className={`flex items-center justify-between rounded-xl border px-4 py-3.5 text-left transition-all duration-150 ${
                        serviceId === s.id
                          ? 'border-graphite-900 bg-graphite-900 text-white shadow-md'
                          : 'border-graphite-200 bg-white hover:border-graphite-300'
                      }`}
                    >
                      <div>
                        <div className="text-sm font-medium">{s.name}</div>
                        <div
                          className={`mt-0.5 text-xs ${
                            serviceId === s.id ? 'text-graphite-300' : 'text-graphite-400'
                          }`}
                        >
                          {s.duration_min} мин
                        </div>
                      </div>
                      <span className="font-display font-semibold">
                        {(s.price_cents / 100).toLocaleString('ru-RU')} ₽
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {step === 2 && (
            <div className="animate-fade-up">
              <h2 className="font-display text-base font-semibold text-graphite-900">
                Выберите дату и время
              </h2>
              <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
                {dates.map((d, i) => {
                  const working = isWorkingDay(d);
                  return (
                    <button
                      key={i}
                      disabled={!working}
                      onClick={() => {
                        setDateOffset(i);
                        setSlot(null);
                      }}
                      className={`flex-none rounded-xl border px-4 py-3 text-center transition-all duration-150 ${
                        dateOffset === i
                          ? 'border-graphite-900 bg-graphite-900 text-white'
                          : working
                            ? 'border-graphite-200 bg-white text-graphite-700 hover:border-graphite-300'
                            : 'cursor-not-allowed border-graphite-100 bg-graphite-50 text-graphite-300'
                      }`}
                    >
                      <div className="text-[10px] font-medium uppercase opacity-70">
                        {DAY_LABELS[d.getDay()]}
                      </div>
                      <div className="mt-0.5 font-display text-lg font-semibold">{d.getDate()}</div>
                    </button>
                  );
                })}
              </div>
              <div className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-4">
                {slotsLoading && (
                  <p className="col-span-full text-sm text-graphite-400">Загрузка слотов...</p>
                )}
                {!slotsLoading && slots.map((s) => (
                  <button
                    key={s.slot_time}
                    disabled={!s.available}
                    onClick={() => setSlot(s.slot_time)}
                    className={`rounded-lg border px-3 py-2.5 text-sm font-medium transition-all duration-150 ${
                      slot === s.slot_time
                        ? 'border-graphite-900 bg-graphite-900 text-white'
                        : s.available
                          ? 'border-graphite-200 bg-white text-graphite-700 hover:border-graphite-400'
                          : 'cursor-not-allowed border-graphite-100 bg-graphite-50 text-graphite-300 line-through'
                    }`}
                  >
                    {s.slot_time}
                  </button>
                ))}
                {!slotsLoading && slots.length === 0 && (
                  <p className="col-span-full text-sm text-graphite-400">
                    На этот день слотов нет — выберите другую дату.
                  </p>
                )}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="animate-fade-up">
              <h2 className="font-display text-base font-semibold text-graphite-900">
                Ваши данные
              </h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="label">
                    <User className="mr-1.5 inline h-3.5 w-3.5" />
                    Имя
                  </label>
                  <input
                    className="input"
                    required
                    placeholder="Иван Иванов"
                    value={form.fullName}
                    onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="label">Телефон</label>
                  <input
                    className="input"
                    required
                    type="tel"
                    placeholder="+7 900 000-00-00"
                    value={form.phone}
                    onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="label">
                    <Car className="mr-1.5 inline h-3.5 w-3.5" />
                    Марка авто
                  </label>
                  <input
                    className="input"
                    placeholder="Toyota"
                    value={form.make}
                    onChange={(e) => setForm((f) => ({ ...f, make: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="label">Модель</label>
                  <input
                    className="input"
                    placeholder="Camry"
                    value={form.model}
                    onChange={(e) => setForm((f) => ({ ...f, model: e.target.value }))}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="label">Госномер (необязательно)</label>
                  <input
                    className="input"
                    placeholder="А123ВС77"
                    value={form.plate}
                    onChange={(e) => setForm((f) => ({ ...f, plate: e.target.value }))}
                  />
                </div>
              </div>

              <div className="mt-5 flex items-start gap-3 rounded-xl bg-graphite-50 px-4 py-3.5 text-sm text-graphite-600">
                <Clock className="mt-0.5 h-4 w-4 flex-none text-graphite-400" />
                <span>
                  {selectedService?.name} ·{' '}
                  {dates[dateOffset].toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}{' '}
                  в {slot} ·{' '}
                  <span className="font-semibold">
                    {((selectedService?.price_cents ?? 0) / 100).toLocaleString('ru-RU')} ₽
                  </span>
                </span>
              </div>

              {error && (
                <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {error}
                </div>
              )}
            </div>
          )}

          {/* Nav buttons */}
          <div className="mt-8 flex gap-3">
            {step > 1 && (
              <button className="btn-secondary flex-1" onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3)}>
                Назад
              </button>
            )}
            {step < 3 ? (
              <button
                className="btn-primary flex-1"
                disabled={!canNext}
                onClick={() => setStep((s) => (s + 1) as 2 | 3)}
              >
                Далее
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button className="btn-primary flex-1" disabled={!canNext || submitting} onClick={submit}>
                <CalendarCheck className="h-4 w-4" />
                {submitting ? 'Отправка...' : 'Записаться'}
              </button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
