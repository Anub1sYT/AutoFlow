import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Gauge, Menu, X } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

export function SiteHeader() {
  const { session, profile } = useAuth();
  const [open, setOpen] = useState(false);

  const dashboardLink = profile?.role === 'super_admin' ? '/super-admin' : '/dashboard';

  const navLinks = [
    { to: '/#features', label: 'Возможности' },
    { to: '/#product', label: 'Платформа' },
    { to: '/#pricing', label: 'Тарифы' },
    { to: '/#reviews', label: 'Отзывы' },
    { to: '/#faq', label: 'FAQ' },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-ink-100/80 bg-milk-100/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-ink-950 text-lime-400">
            <Gauge className="h-4.5 w-4.5" />
          </span>
          <span className="font-display text-[17px] font-bold tracking-tight text-ink-950">
            AutoFlow
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {navLinks.map((item) => (
            <a
              key={item.label}
              href={item.to}
              className="rounded-lg px-3 py-2 text-sm font-medium text-ink-600 transition-colors hover:bg-milk-200 hover:text-ink-950"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          {session ? (
            <Link to={dashboardLink} className="btn-primary">
              Моя панель
            </Link>
          ) : (
            <>
              <Link to="/login" className="btn-ghost">
                Войти
              </Link>
              <Link to="/register" className="btn-brand">
                Создать сайт
              </Link>
            </>
          )}
        </div>

        <button
          className="btn-ghost md:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-label="Меню"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-ink-100 bg-milk-100 px-4 pb-4 pt-2 md:hidden animate-slide-down">
          {navLinks.map((item) => (
            <a
              key={item.label}
              href={item.to}
              onClick={() => setOpen(false)}
              className="block rounded-lg px-3 py-2.5 text-sm font-medium text-ink-700 hover:bg-milk-200"
            >
              {item.label}
            </a>
          ))}
          <div className="mt-3 flex flex-col gap-2">
            {session ? (
              <Link to={dashboardLink} className="btn-primary w-full">
                Моя панель
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn-secondary w-full">
                  Войти
                </Link>
                <Link to="/register" className="btn-brand w-full">
                  Создать сайт
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

export function SiteFooter() {
  const cols = [
    {
      title: 'Продукт',
      links: ['Возможности', 'Тарифы', 'Онлайн-запись', 'CRM'],
    },
    {
      title: 'Компания',
      links: ['О платформе', 'Отзывы', 'Блог', 'Контакты'],
    },
    {
      title: 'Поддержка',
      links: ['Помощь', 'Документация', 'Статус', 'Партнёрам'],
    },
  ];
  return (
    <footer className="border-t border-ink-100 bg-ink-950 text-ink-300">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-lime-400 text-ink-950">
                <Gauge className="h-4.5 w-4.5" />
              </span>
              <span className="font-display text-[17px] font-bold tracking-tight text-white">
                AutoFlow
              </span>
            </div>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-ink-400">
              Платформа онлайн-записи, CRM и сайтов для автомоек, автосервисов и детейлинг-центров.
            </p>
            <div className="mt-5 flex gap-2">
              {['RU', 'KZ', 'BY'].map((c) => (
                <span
                  key={c}
                  className="rounded-md bg-white/5 px-2 py-1 text-[11px] font-medium text-ink-400"
                >
                  {c}
                </span>
              ))}
            </div>
          </div>
          {cols.map((col) => (
            <div key={col.title}>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-ink-500">
                {col.title}
              </h4>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((l) => (
                  <li key={l}>
                    <a href="/" className="text-sm text-ink-400 transition-colors hover:text-white">
                      {l}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-12 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-ink-500 sm:flex-row sm:items-center sm:justify-between">
          <span>© {new Date().getFullYear()} AutoFlow. Все права защищены.</span>
          <div className="flex gap-4">
            <a href="/" className="transition-colors hover:text-white">
              Условия
            </a>
            <a href="/" className="transition-colors hover:text-white">
              Конфиденциальность
            </a>
            <a href="/" className="transition-colors hover:text-white">
              Cookie
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
