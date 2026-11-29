import { Link } from 'react-router-dom';
import {
  Gauge,
  CalendarCheck,
  Users,
  BarChart3,
  LayoutDashboard,
  ShieldCheck,
  ArrowRight,
  Check,
  Star,
  Globe,
  Smartphone,
  Zap,
  Sparkles,
  Car,
  Wrench,
  Clock,
  TrendingUp,
  ChevronDown,
} from 'lucide-react';
import { SiteHeader, SiteFooter } from '@/components/layout/SiteLayout';
import { DashboardMock, CrmMock } from '@/components/ui/ProductMocks';

const features = [
  {
    icon: Globe,
    title: 'Сайт с онлайн-записью',
    text: 'Готовая страница компании с записью 24/7 — делитесь ссылкой, клиенты сами выбирают услугу и время.',
  },
  {
    icon: CalendarCheck,
    title: 'Умное расписание',
    text: 'Слоты подстраиваются под длительность услуг и рабочие часы. Двойные бронирования исключены.',
  },
  {
    icon: Users,
    title: 'CRM клиентов и авто',
    text: 'История визитов, автомобили, контакты и заметки — всё в одной базе, изолированной по компании.',
  },
  {
    icon: BarChart3,
    title: 'Аналитика',
    text: 'Загрузка, выручка, популярные услуги и возврат клиентов — на наглядных графиках.',
  },
  {
    icon: LayoutDashboard,
    title: 'Панель управления',
    text: 'Записи, услуги, расписание и настройки в одном интерфейсе — с телефона или компьютера.',
  },
  {
    icon: ShieldCheck,
    title: 'Безопасность данных',
    text: 'Изоляция компаний на уровне базы данных. Клиенты одной мойки не видят данные другой.',
  },
];

const steps = [
  {
    n: '01',
    title: 'Зарегистрируйте компанию',
    text: 'Название, город и тип бизнеса — мойка, сервис или детейлинг. Аккаунт готов за минуту.',
  },
  {
    n: '02',
    title: 'Добавьте услуги и график',
    text: 'Цены, длительность и рабочие часы. Прайс-лист сразу появляется на сайте компании.',
  },
  {
    n: '03',
    title: 'Принимайте записи',
    text: 'Клиенты бронируют онлайн. Вы видите записи, подтверждаете и ведёте базу в одной панели.',
  },
];

const plans = [
  {
    name: 'Free',
    price: '0 ₽',
    period: 'навсегда',
    tagline: 'Старт без вложений',
    features: ['До 30 записей в месяц', 'Онлайн-запись', '1 сотрудник', 'Базовый сайт компании'],
    cta: 'Начать бесплатно',
  },
  {
    name: 'Basic',
    price: '1 490 ₽',
    period: 'в месяц',
    tagline: 'Для растущего бизнеса',
    features: [
      'Неограниченные записи',
      'CRM клиентов и авто',
      'До 5 сотрудников',
      'Расписание и слоты',
      'Аналитика загрузки',
    ],
    featured: true,
    cta: 'Выбрать Basic',
  },
  {
    name: 'Pro',
    price: '3 990 ₽',
    period: 'в месяц',
    tagline: 'Для сетей и студий',
    features: [
      'Всё из Basic',
      'Расширенная аналитика',
      'Несколько филиалов',
      'Приоритетная поддержка',
      'Белый лейбл',
    ],
    cta: 'Выбрать Pro',
  },
];

const stats = [
  { value: '340+', label: 'компаний на платформе' },
  { value: '128K', label: 'записей в месяц' },
  { value: '98%', label: 'довольных клиентов' },
  { value: '4.9', label: 'средняя оценка' },
];

const reviews = [
  {
    name: 'Артём Лебедев',
    role: 'Prime Wash, Москва',
    text: 'Перешли с бумажных записей — загрузка выросла на 30%, а звонков стало в разы меньше. Клиенты сами бронируют.',
    rating: 5,
  },
  {
    name: 'Сергей Ким',
    role: 'Detail Studio, СПб',
    text: 'CRM с историей клиентов и авто — то, чего не хватало. Видно, кто когда приезжал и что делали. Рекомендую.',
    rating: 5,
  },
  {
    name: 'Марина Зайцева',
    role: 'АвтоСервис Юг, Краснодар',
    text: 'Сайт компании получил за вечер. Записи идут постоянно, расписание видно сразу. Поддержка отвечает быстро.',
    rating: 5,
  },
];

const faqs = [
  {
    q: 'Нужен ли мне отдельный сайт?',
    a: 'Нет. Каждая компания получает готовую страницу с онлайн-записью на домене AutoFlow. При желании можно подключить свой домен на тарифе Pro.',
  },
  {
    q: 'Сколько времени занимает запуск?',
    a: 'Регистрация — около минуты. Добавление услуг и графика — ещё несколько. В тот же день вы можете принимать первые онлайн-записи.',
  },
  {
    q: 'Подходит ли для нескольких филиалов?',
    a: 'Да. На тарифе Pro можно управлять несколькими компаниями из одного аккаунта, у каждой — свой сайт и расписание.',
  },
  {
    q: 'Безопасны ли данные клиентов?',
    a: 'Да. Данные каждой компании изолированы на уровне базы данных. Мы не передаём информацию третьим лицам.',
  },
];

const typeIcons = [
  { icon: Car, label: 'Автомойки' },
  { icon: Wrench, label: 'Автосервисы' },
  { icon: Sparkles, label: 'Детейлинг-центры' },
];

export function LandingPage() {
  return (
    <div className="min-h-screen bg-milk-100">
      <SiteHeader />

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-ink-100">
        <div className="pointer-events-none absolute inset-0 grid-bg opacity-60" />
        <div className="section relative py-16 sm:py-20 lg:py-24">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <div className="animate-fade-up">
              <div className="inline-flex items-center gap-2 rounded-full border border-ink-200 bg-white px-3.5 py-1.5 text-xs font-medium text-ink-600">
                <Zap className="h-3.5 w-3.5 text-brand-600" />
                Платформа для авто бизнеса
                <span className="rounded-full bg-lime-400 px-1.5 py-0.5 text-[10px] font-bold text-ink-950">
                  NEW
                </span>
              </div>
              <h1 className="mt-6 font-display text-4xl font-bold leading-[1.08] tracking-tight text-ink-950 text-balance sm:text-5xl">
                Онлайн-запись, CRM и сайт
                <span className="block text-ink-400">для автомобильного бизнеса</span>
              </h1>
              <p className="mt-5 max-w-lg text-base leading-relaxed text-ink-500">
                AutoFlow даёт автомойкам, автосервисам и детейлинг-центрам готовый сайт с записью
                24/7, базу клиентов и панель управления — без программистов и установки.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link to="/register" className="btn-brand px-6 py-3 text-base w-full sm:w-auto">
                  Создать сайт компании
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link to="/login" className="btn-secondary px-6 py-3 text-base w-full sm:w-auto">
                  Войти в панель
                </Link>
              </div>
              <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3">
                {typeIcons.map(({ icon: Icon, label }) => (
                  <div key={label} className="flex items-center gap-2 text-ink-500">
                    <Icon className="h-4 w-4 text-ink-300" />
                    <span className="text-sm font-medium">{label}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="animate-fade-up [animation-delay:150ms]">
              <DashboardMock />
            </div>
          </div>
        </div>
      </section>

      {/* Stats strip */}
      <section className="border-b border-ink-100 bg-white">
        <div className="section py-8">
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
            {stats.map((s) => (
              <div key={s.label} className="text-center sm:text-left">
                <div className="font-display text-2xl font-bold tracking-tight text-ink-950 sm:text-3xl">
                  {s.value}
                </div>
                <div className="mt-1 text-xs text-ink-400 sm:text-sm">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Automotive business block — visual panel */}
      <section id="product" className="border-b border-ink-100">
        <div className="section py-16 sm:py-20 lg:py-24">
          <div className="grid items-center gap-10 lg:grid-cols-2">
            <div className="order-2 lg:order-1">
              <div className="relative overflow-hidden rounded-3xl border border-ink-200 bg-ink-950 p-8 sm:p-10">
                <div className="pointer-events-none absolute inset-0 grid-bg opacity-[0.07]" />
                <div className="relative">
                  <div className="flex items-center gap-2 text-xs font-medium text-lime-400">
                    <span className="h-1.5 w-1.5 rounded-full bg-lime-400" />
                    Детейлинг-центр · Example Studio
                  </div>
                  <div className="mt-6 grid grid-cols-2 gap-3">
                    {[
                      { label: 'Полировка кузова', price: 'от 8 900 ₽', time: '4 часа' },
                      { label: 'Защитное покрытие', price: 'от 15 000 ₽', time: '6 часов' },
                      { label: 'Химчистка салона', price: 'от 4 500 ₽', time: '3 часа' },
                      { label: 'Керамика 9H', price: 'от 22 000 ₽', time: '2 дня' },
                    ].map((s) => (
                      <div
                        key={s.label}
                        className="rounded-xl border border-white/10 bg-white/[0.03] p-4 transition-colors hover:bg-white/[0.06]"
                      >
                        <div className="text-sm font-medium text-white">{s.label}</div>
                        <div className="mt-1 font-display text-lg font-bold text-lime-400">
                          {s.price}
                        </div>
                        <div className="mt-0.5 flex items-center gap-1 text-[11px] text-ink-400">
                          <Clock className="h-3 w-3" />
                          {s.time}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-6 flex items-center justify-between rounded-xl bg-white/[0.04] px-4 py-3">
                    <div>
                      <div className="text-xs text-ink-400">Ближайший свободный слот</div>
                      <div className="text-sm font-semibold text-white">Сегодня, 16:00</div>
                    </div>
                    <span className="rounded-lg bg-lime-400 px-4 py-2 text-xs font-bold text-ink-950">
                      Записаться
                    </span>
                  </div>
                </div>
              </div>
            </div>
            <div className="order-1 lg:order-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-brand-600">
                Сайт компании
              </span>
              <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-ink-950 text-balance sm:text-4xl">
                Готовая страница с прайсом и записью
              </h2>
              <p className="mt-4 text-base leading-relaxed text-ink-500">
                Каждая компания получает собственную страницу с услугами, ценами, графиком работы и
                кнопкой онлайн-записи. Клиенты бронируют за минуту — без звонков и переписки.
              </p>
              <ul className="mt-6 space-y-3">
                {[
                  'Прайс-лист с длительностью и ценой каждой услуги',
                  'Адрес, часы работы и рабочие дни недели',
                  'Онлайн-запись с выбором услуги, даты и времени',
                  'Адаптивная страница — открывается с любого телефона',
                ].map((f) => (
                  <li key={f} className="flex items-start gap-2.5 text-sm text-ink-700">
                    <Check className="mt-0.5 h-4 w-4 flex-none text-brand-600" />
                    {f}
                  </li>
                ))}
              </ul>
              <Link
                to="/business/prime-wash"
                className="btn-secondary mt-8"
              >
                Посмотреть пример
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* CRM block */}
      <section className="border-b border-ink-100 bg-white">
        <div className="section py-16 sm:py-20 lg:py-24">
          <div className="grid items-center gap-10 lg:grid-cols-2">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-brand-600">
                CRM
              </span>
              <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-ink-950 text-balance sm:text-4xl">
                База клиентов и автомобилей
              </h2>
              <p className="mt-4 text-base leading-relaxed text-ink-500">
                Каждый клиент и его авто автоматически попадают в базу при первой записи. Видите
                историю визитов, контакты и заметки — никогда не забываете постоянных клиентов.
              </p>
              <div className="mt-6 grid grid-cols-2 gap-4">
                {[
                  { icon: Users, label: '342 клиента', hint: 'в базе' },
                  { icon: Car, label: '198 авто', hint: 'с историей' },
                  { icon: TrendingUp, label: '+23%', hint: 'возврат клиентов' },
                  { icon: Clock, label: '8 мин', hint: 'среднее обслуживание' },
                ].map((m) => (
                  <div key={m.label} className="card p-4">
                    <m.icon className="h-5 w-5 text-brand-600" />
                    <div className="mt-3 font-display text-lg font-bold text-ink-950">
                      {m.label}
                    </div>
                    <div className="text-xs text-ink-400">{m.hint}</div>
                  </div>
                ))}
              </div>
            </div>
            <div className="animate-fade-up">
              <CrmMock />
            </div>
          </div>
        </div>
      </section>

      {/* Dark schedule block */}
      <section className="border-b border-ink-100 bg-ink-950">
        <div className="section py-16 sm:py-20 lg:py-24">
          <div className="grid items-center gap-10 lg:grid-cols-2">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-lime-400">
                Расписание
              </span>
              <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-white text-balance sm:text-4xl">
                Календарь записей под контролем
              </h2>
              <p className="mt-4 max-w-md text-base leading-relaxed text-ink-400">
                Видите всю неделю в одном экране. Цветом отмечены подтверждённые, ожидающие и
                завершённые записи. Переключайтесь между днём, неделей и сотрудником.
              </p>
              <ul className="mt-6 space-y-3">
                {[
                  'Слоты с учётом длительности услуг',
                  'Цветовые статусы: ожидает, подтверждена, в работе',
                  'Перенос и отмена в один клик',
                  'Уведомления о новых записях',
                ].map((f) => (
                  <li key={f} className="flex items-start gap-2.5 text-sm text-ink-300">
                    <Check className="mt-0.5 h-4 w-4 flex-none text-lime-400" />
                    {f}
                  </li>
                ))}
              </ul>
            </div>
            <div className="animate-fade-up">
              <DashboardMock variant="calendar" />
            </div>
          </div>
        </div>
      </section>

      {/* Features grid */}
      <section id="features" className="border-b border-ink-100">
        <div className="section py-16 sm:py-20 lg:py-24">
          <div className="max-w-2xl">
            <span className="text-xs font-semibold uppercase tracking-wider text-brand-600">
              Возможности
            </span>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-ink-950 text-balance sm:text-4xl">
              Всё для работы в одном окне
            </h2>
            <p className="mt-4 text-base text-ink-500">
              От первой записи клиента до аналитики выручки — AutoFlow закрывает ежедневные задачи
              авто бизнеса.
            </p>
          </div>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {features.map(({ icon: Icon, title, text }, i) => (
              <div
                key={title}
                className="card group p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-lift"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-ink-950 text-white transition-colors duration-300 group-hover:bg-brand-600">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-5 font-display text-base font-semibold text-ink-950">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-500">{text}</p>
                <span className="mt-4 inline-block text-xs font-semibold text-ink-300">
                  0{i + 1}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Steps */}
      <section className="border-b border-ink-100 bg-white">
        <div className="section py-16 sm:py-20 lg:py-24">
          <div className="max-w-2xl">
            <span className="text-xs font-semibold uppercase tracking-wider text-brand-600">
              Запуск
            </span>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-ink-950 text-balance sm:text-4xl">
              Запуск за один вечер
            </h2>
            <p className="mt-4 text-base text-ink-500">
              Никаких установок и подрядчиков — от регистрации до первой записи в тот же день.
            </p>
          </div>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {steps.map((s, i) => (
              <div key={s.n} className="relative">
                {i < steps.length - 1 && (
                  <div className="absolute left-[2.25rem] top-11 hidden h-px w-[calc(100%-2.25rem)] bg-ink-200 md:block" />
                )}
                <div className="card relative h-full p-6">
                  <span className="font-display text-3xl font-bold text-ink-200">{s.n}</span>
                  <h3 className="mt-3 font-display text-base font-semibold text-ink-950">
                    {s.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-500">{s.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Reviews */}
      <section id="reviews" className="border-b border-ink-100">
        <div className="section py-16 sm:py-20 lg:py-24">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div className="max-w-xl">
              <span className="text-xs font-semibold uppercase tracking-wider text-brand-600">
                Отзывы
              </span>
              <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-ink-950 text-balance sm:text-4xl">
                Авто бизнесу доверяют
              </h2>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-ink-200 bg-white px-4 py-2.5">
              <div className="flex">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className="h-4 w-4 fill-lime-400 text-lime-400" />
                ))}
              </div>
              <span className="text-sm font-semibold text-ink-950">4.9</span>
              <span className="text-xs text-ink-400">· 240 отзывов</span>
            </div>
          </div>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {reviews.map((r) => (
              <div key={r.name} className="card flex flex-col p-6">
                <div className="flex gap-0.5">
                  {Array.from({ length: r.rating }).map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-lime-400 text-lime-400" />
                  ))}
                </div>
                <p className="mt-4 flex-1 text-sm leading-relaxed text-ink-700">«{r.text}»</p>
                <div className="mt-5 flex items-center gap-3 border-t border-ink-100 pt-4">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-50 text-xs font-semibold text-brand-700">
                    {r.name.split(' ').map((p) => p[0]).join('')}
                  </span>
                  <div>
                    <div className="text-sm font-medium text-ink-950">{r.name}</div>
                    <div className="text-xs text-ink-400">{r.role}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="border-b border-ink-100 bg-white">
        <div className="section py-16 sm:py-20 lg:py-24">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-semibold uppercase tracking-wider text-brand-600">
              Тарифы
            </span>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-ink-950 text-balance sm:text-4xl">
              Прозрачные тарифы
            </h2>
            <p className="mt-4 text-base text-ink-500">
              Начните бесплатно и растите вместе с записями. Без скрытых платежей.
            </p>
          </div>
          <div className="mt-12 grid gap-6 lg:grid-cols-3">
            {plans.map((plan) => (
              <div
                key={plan.name}
                className={`card relative flex flex-col p-7 ${
                  plan.featured ? 'ring-2 ring-brand-600' : ''
                }`}
              >
                {plan.featured && (
                  <span className="absolute -top-3 left-7 rounded-full bg-brand-600 px-3 py-1 text-xs font-semibold text-white">
                    Популярный
                  </span>
                )}
                <div className="text-xs font-medium text-ink-400">{plan.tagline}</div>
                <h3 className="mt-1 font-display text-lg font-bold text-ink-950">{plan.name}</h3>
                <div className="mt-3 flex items-baseline gap-1.5">
                  <span className="font-display text-4xl font-bold tracking-tight text-ink-950">
                    {plan.price}
                  </span>
                  <span className="text-sm text-ink-400">/ {plan.period}</span>
                </div>
                <ul className="mt-6 flex-1 space-y-3">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-center gap-2.5 text-sm text-ink-700">
                      <Check className="h-4 w-4 flex-none text-brand-600" />
                      {f}
                    </li>
                  ))}
                </ul>
                <Link
                  to="/register"
                  className={`mt-8 w-full ${plan.featured ? 'btn-brand' : 'btn-secondary'} py-3`}
                >
                  {plan.cta}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="border-b border-ink-100">
        <div className="section py-16 sm:py-20 lg:py-24">
          <div className="grid gap-12 lg:grid-cols-[1fr_1.4fr]">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-brand-600">
                FAQ
              </span>
              <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-ink-950 text-balance sm:text-4xl">
                Частые вопросы
              </h2>
              <p className="mt-4 text-base text-ink-500">
                Не нашли ответ? Напишите в поддержку — отвечаем в течение дня.
              </p>
              <div className="mt-6 flex items-center gap-2 rounded-xl bg-milk-200 px-4 py-3 text-sm text-ink-600">
                <Smartphone className="h-4 w-4 text-brand-600" />
                Работает на любом телефоне и компьютере
              </div>
            </div>
            <div className="divide-y divide-ink-100">
              {faqs.map((f) => (
                <details key={f.q} className="group py-5">
                  <summary className="flex cursor-pointer items-center justify-between gap-4 list-none">
                    <span className="font-display text-base font-semibold text-ink-950">
                      {f.q}
                    </span>
                    <ChevronDown className="h-5 w-5 flex-none text-ink-400 transition-transform duration-200 group-open:rotate-180" />
                  </summary>
                  <p className="mt-3 text-sm leading-relaxed text-ink-500">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-ink-950">
        <div className="section py-16 text-center sm:py-20">
          <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-xs font-medium text-ink-300">
            <Gauge className="h-3.5 w-3.5 text-lime-400" />
            Готовы начать?
          </div>
          <h2 className="mx-auto mt-6 max-w-2xl font-display text-3xl font-bold tracking-tight text-white text-balance sm:text-4xl">
            Запустите онлайн-запись за один вечер
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-ink-400">
            Первая запись уже сегодня. Бесплатно — без карты и обязательств.
          </p>
          <Link
            to="/register"
            className="mt-8 inline-flex items-center gap-2 rounded-xl bg-lime-400 px-7 py-3 text-base font-bold text-ink-950 transition-all duration-200 hover:bg-lime-500 hover:shadow-lift active:scale-[0.98]"
          >
            Создать сайт компании
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
