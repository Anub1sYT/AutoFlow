import { CheckCircle2, Clock, User, Car, TrendingUp, Calendar } from 'lucide-react';

/* A faithful mock of the AutoFlow business dashboard used across the landing page.
   Purely presentational — no data deps. */

export function DashboardMock({ variant = 'overview' }: { variant?: 'overview' | 'calendar' }) {
  if (variant === 'calendar') return <CalendarMock />;
  return <OverviewMock />;
}

function OverviewMock() {
  const stats = [
    { label: 'Записей сегодня', value: '24', delta: '+12%', icon: Calendar },
    { label: 'Выручка недели', value: '318 400 ₽', delta: '+8%', icon: TrendingUp },
    { label: 'Новых клиентов', value: '47', delta: '+23%', icon: User },
    { label: 'Загрузка', value: '86%', delta: '+4%', icon: Clock },
  ];
  const appointments = [
    { time: '09:00', name: 'BMW X5 · А777ВС', service: 'Комплексная мойка', status: 'Завершена' },
    { time: '10:30', name: 'Toyota Camry · О220РМ', service: 'Химчистка салона', status: 'В работе' },
    { time: '12:00', name: 'Audi Q7 · Е412КТ', service: 'Полировка кузова', status: 'Подтверждена' },
    { time: '14:00', name: 'Mercedes C · Р008ВХ', service: 'Мойка экспресс', status: 'Ожидает' },
    { time: '15:30', name: 'Volkswagen T · М104ОР', service: 'Защитное покрытие', status: 'Подтверждена' },
  ];
  const bars = [40, 65, 52, 78, 90, 60, 72];

  return (
    <div className="overflow-hidden rounded-2xl border border-ink-200 bg-white shadow-lift">
      {/* top bar */}
      <div className="flex items-center gap-2 border-b border-ink-100 px-4 py-3">
        <span className="h-2.5 w-2.5 rounded-full bg-ink-200" />
        <span className="h-2.5 w-2.5 rounded-full bg-ink-200" />
        <span className="h-2.5 w-2.5 rounded-full bg-ink-200" />
        <span className="ml-3 rounded-md bg-milk-200 px-2.5 py-1 text-[11px] font-medium text-ink-500">
          autoflow.app / prime-wash / dashboard
        </span>
      </div>
      <div className="grid gap-0 sm:grid-cols-[200px_1fr]">
        {/* sidebar */}
        <div className="hidden border-r border-ink-100 bg-milk-50 p-3 sm:block">
          <div className="rounded-lg bg-ink-950 px-3 py-2 text-xs font-semibold text-white">
            Обзор
          </div>
          {['Записи', 'Клиенты', 'Услуги', 'Расписание', 'Аналитика', 'Настройки'].map((l) => (
            <div
              key={l}
              className="mt-1 rounded-lg px-3 py-2 text-xs font-medium text-ink-500"
            >
              {l}
            </div>
          ))}
        </div>
        {/* main */}
        <div className="p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <div className="text-sm font-semibold text-ink-950">Prime Wash · сегодня</div>
            <span className="badge bg-lime-50 text-ink-950 ring-1 ring-lime-200">
              <span className="h-1.5 w-1.5 rounded-full bg-lime-500" />
              Онлайн
            </span>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {stats.map((s) => (
              <div key={s.label} className="rounded-xl border border-ink-100 bg-milk-50 p-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-medium uppercase tracking-wide text-ink-400">
                    {s.label}
                  </span>
                  <s.icon className="h-3.5 w-3.5 text-ink-300" />
                </div>
                <div className="mt-1.5 font-display text-base font-bold text-ink-950">
                  {s.value}
                </div>
                <div className="text-[10px] font-medium text-lime-600">{s.delta}</div>
              </div>
            ))}
          </div>
          <div className="mt-4 grid gap-3 lg:grid-cols-[1.4fr_1fr]">
            {/* chart */}
            <div className="rounded-xl border border-ink-100 p-4">
              <div className="text-xs font-semibold text-ink-700">Записи за неделю</div>
              <div className="mt-3 flex h-24 items-end gap-2">
                {bars.map((h, i) => (
                  <div key={i} className="flex flex-1 flex-col items-center gap-1.5">
                    <div
                      className="w-full rounded-md bg-brand-600"
                      style={{ height: `${h}%` }}
                    />
                    <span className="text-[9px] text-ink-400">
                      {['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'][i]}
                    </span>
                  </div>
                ))}
              </div>
            </div>
            {/* appointments */}
            <div className="rounded-xl border border-ink-100 p-4">
              <div className="text-xs font-semibold text-ink-700">Ближайшие записи</div>
              <div className="mt-2 space-y-2">
                {appointments.slice(0, 3).map((a) => (
                  <div key={a.time} className="flex items-center gap-2.5">
                    <span className="font-display text-xs font-semibold text-ink-950">
                      {a.time}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[11px] font-medium text-ink-800">
                        {a.name}
                      </div>
                      <div className="truncate text-[10px] text-ink-400">{a.service}</div>
                    </div>
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[9px] font-medium ${
                        a.status === 'Завершена'
                          ? 'bg-lime-50 text-ink-950 ring-1 ring-lime-200'
                          : a.status === 'В работе'
                            ? 'bg-brand-50 text-brand-700 ring-1 ring-brand-200'
                            : 'bg-milk-200 text-ink-600'
                      }`}
                    >
                      {a.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function CalendarMock() {
  const days = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
  const grid = Array.from({ length: 7 * 3 }, (_, i) => {
    const day = i % 7;
    const row = Math.floor(i / 7);
    const count = [2, 4, 3, 5, 6, 3, 1][day] - row;
    return { day, count: Math.max(0, count) };
  });
  const slots = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00'];

  return (
    <div className="overflow-hidden rounded-2xl border border-ink-200 bg-ink-950 shadow-lift">
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
        <div>
          <div className="text-sm font-semibold text-white">Расписание · Prime Wash</div>
          <div className="text-xs text-ink-400">25 ноября — 1 декабря</div>
        </div>
        <div className="flex gap-1.5">
          <span className="rounded-md bg-white/5 px-2 py-1 text-[11px] text-ink-300">День</span>
          <span className="rounded-md bg-lime-400 px-2 py-1 text-[11px] font-semibold text-ink-950">
            Неделя
          </span>
        </div>
      </div>
      <div className="grid grid-cols-[60px_1fr]">
        <div className="border-r border-white/10 py-2">
          {slots.map((s) => (
            <div
              key={s}
              className="flex h-10 items-center px-3 text-[10px] font-medium text-ink-500"
            >
              {s}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {days.map((d) => (
            <div
              key={d}
              className="border-b border-white/5 py-2 text-center text-[10px] font-medium text-ink-400"
            >
              {d}
            </div>
          ))}
          {Array.from({ length: 7 * 8 }).map((_, i) => {
            const day = i % 7;
            const filled = [2, 4, 1, 3, 0, 5, 1].includes(((i % 11) + day) % 8);
            const tones = [
              'bg-brand-600/80 text-white',
              'bg-lime-400 text-ink-950',
              'bg-white/5 text-ink-400',
            ];
            const tone = filled ? tones[day % 2] : tones[2];
            return (
              <div
                key={i}
                className={`m-0.5 h-9 rounded-md px-1.5 py-1 text-[9px] font-medium ${tone}`}
              >
                {filled ? 'BMW X5' : ''}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function CrmMock() {
  const clients = [
    { name: 'Алексей Морозов', phone: '+7 905 112-34-56', visits: 14, car: 'BMW X5', last: '3 дня назад' },
    { name: 'Ирина Соколова', phone: '+7 916 220-18-04', visits: 8, car: 'Audi Q7', last: 'Неделю назад' },
    { name: 'Дмитрий Орлов', phone: '+7 903 558-71-22', visits: 23, car: 'Mercedes GLE', last: 'Вчера' },
  ];
  return (
    <div className="overflow-hidden rounded-2xl border border-ink-200 bg-white shadow-lift">
      <div className="flex items-center justify-between border-b border-ink-100 px-5 py-3.5">
        <div className="text-sm font-semibold text-ink-950">Клиенты · CRM</div>
        <span className="rounded-md bg-milk-200 px-2 py-1 text-[11px] font-medium text-ink-500">
          342 клиента
        </span>
      </div>
      <div className="divide-y divide-ink-100">
        {clients.map((c) => (
          <div key={c.phone} className="flex items-center gap-4 px-5 py-3.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-50 text-xs font-semibold text-brand-700">
              {c.name.split(' ').map((p) => p[0]).join('')}
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-medium text-ink-900">{c.name}</div>
              <div className="text-xs text-ink-400">{c.phone}</div>
            </div>
            <div className="hidden text-right sm:block">
              <div className="flex items-center gap-1.5 text-xs text-ink-600">
                <Car className="h-3.5 w-3.5 text-ink-400" />
                {c.car}
              </div>
              <div className="mt-0.5 text-[11px] text-ink-400">{c.last}</div>
            </div>
            <div className="text-right">
              <div className="font-display text-sm font-bold text-ink-950">{c.visits}</div>
              <div className="text-[10px] text-ink-400">визитов</div>
            </div>
            <CheckCircle2 className="h-4 w-4 text-lime-500" />
          </div>
        ))}
      </div>
    </div>
  );
}
