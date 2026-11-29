import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Gauge, Check } from 'lucide-react';

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    <div className="flex min-h-screen">
      {/* Left visual panel */}
      <div className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-ink-950 p-10 lg:flex xl:p-14">
        <div className="pointer-events-none absolute inset-0 grid-bg opacity-[0.06]" />
        <div
          className="pointer-events-none absolute -right-24 top-1/3 h-72 w-72 rounded-full bg-brand-600/20 blur-3xl"
          aria-hidden
        />
        <Link to="/" className="relative flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-lime-400 text-ink-950">
            <Gauge className="h-5 w-5" />
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-white">AutoFlow</span>
        </Link>
        <div className="relative">
          <h2 className="max-w-md font-display text-3xl font-bold leading-tight tracking-tight text-white">
            Платформа онлайн-записи для авто бизнеса
          </h2>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-ink-400">
            Сайт компании, CRM клиентов и умное расписание — в одном аккаунте.
          </p>
          <div className="mt-8 space-y-3">
            {[
              'Готовый сайт с онлайн-записью 24/7',
              'CRM клиентов и автомобилей',
              'Расписание и аналитика выручки',
            ].map((f) => (
              <div key={f} className="flex items-center gap-3 text-sm text-ink-300">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-lime-400 text-ink-950">
                  <Check className="h-3 w-3" />
                </span>
                {f}
              </div>
            ))}
          </div>
          <div className="mt-10 grid max-w-md grid-cols-3 gap-3">
            {[
              { value: '340+', label: 'компаний' },
              { value: '128K', label: 'записей/мес' },
              { value: '4.9', label: 'оценка' },
            ].map((s) => (
              <div
                key={s.label}
                className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5"
              >
                <div className="font-display text-xl font-bold text-white">{s.value}</div>
                <div className="mt-0.5 text-[11px] text-ink-400">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="relative text-xs text-ink-500">© {new Date().getFullYear()} AutoFlow</div>
      </div>

      {/* Right form panel */}
      <div className="flex w-full items-center justify-center bg-milk-100 px-4 py-12 sm:px-6 lg:w-1/2">
        <div className="w-full max-w-md animate-fade-up">
          <div className="mb-8 lg:hidden">
            <Link to="/" className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-ink-950 text-lime-400">
                <Gauge className="h-5 w-5" />
              </span>
              <span className="font-display text-lg font-bold tracking-tight text-ink-950">
                AutoFlow
              </span>
            </Link>
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink-950">{title}</h1>
          <p className="mt-2 text-sm text-ink-500">{subtitle}</p>
          <div className="mt-8">{children}</div>
          <div className="mt-6 text-sm text-ink-500">{footer}</div>
        </div>
      </div>
    </div>
  );
}

export function useFormError() {
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const submit = async (fn: () => Promise<void>) => {
    setError(null);
    setSubmitting(true);
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Что-то пошло не так. Попробуйте ещё раз.');
    } finally {
      setSubmitting(false);
    }
  };

  return { error, submitting, submit, setError };
}

export function ErrorAlert({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 animate-fade-in">
      {message}
    </div>
  );
}

export function SubmitButton({
  submitting,
  children,
  disabled,
}: {
  submitting: boolean;
  children: ReactNode;
  disabled?: boolean;
}) {
  return (
    <button type="submit" className="btn-brand w-full py-3" disabled={submitting || disabled}>
      {submitting ? (
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
      ) : (
        children
      )}
    </button>
  );
}
