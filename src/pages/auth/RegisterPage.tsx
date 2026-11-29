import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Car, Wrench, Sparkles } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { AuthShell, useFormError, ErrorAlert, SubmitButton } from '@/components/auth/AuthShell';
import type { BusinessType } from '@/lib/database.types';

const businessTypes: { value: BusinessType; label: string; icon: typeof Car }[] = [
  { value: 'car_wash', label: 'Автомойка', icon: Car },
  { value: 'service', label: 'Автосервис', icon: Wrench },
  { value: 'detailing', label: 'Детейлинг', icon: Sparkles },
];

export function RegisterPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    businessName: '',
    city: '',
    businessType: 'car_wash' as BusinessType,
  });
  const { error, submitting, submit, setError } = useFormError();

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const slugify = (name: string) =>
    name
      .toLowerCase()
      .replace(/[^a-z0-9а-яё]+/gi, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'company';

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (form.password.length < 8) {
      setError('Пароль должен содержать минимум 8 символов.');
      return;
    }
    submit(async () => {
      const { data, error: authError } = await supabase.auth.signUp({
        email: form.email,
        password: form.password,
        options: {
          data: { full_name: form.fullName },
        },
      });
      if (authError) throw authError;
      if (!data.user) throw new Error('Не удалось создать аккаунт. Попробуйте ещё раз.');

      const slugBase = slugify(form.businessName);
      const slug = `${slugBase}-${Math.random().toString(36).slice(2, 6)}`;

      const { error: bizError } = await supabase.from('businesses').insert({
        slug,
        name: form.businessName,
        business_type: form.businessType,
        city: form.city,
        owner_id: data.user.id,
        status: 'active',
      });
      if (bizError) throw bizError;

      navigate('/dashboard', { replace: true });
    });
  };

  return (
    <AuthShell
      title="Регистрация компании"
      subtitle="Создайте аккаунт и получите сайт с онлайн-записью."
      footer={
        <>
          Уже есть аккаунт?{' '}
          <Link to="/login" className="font-semibold text-ink-950 hover:underline">
            Войти
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-5">
        {error && <ErrorAlert message={error} />}
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="fullName" className="label">
              Ваше имя
            </label>
            <input
              id="fullName"
              type="text"
              required
              className="input"
              placeholder="Иван Иванов"
              value={form.fullName}
              onChange={set('fullName')}
            />
          </div>
          <div>
            <label htmlFor="city" className="label">
              Город
            </label>
            <input
              id="city"
              type="text"
              required
              className="input"
              placeholder="Москва"
              value={form.city}
              onChange={set('city')}
            />
          </div>
        </div>
        <div>
          <label htmlFor="regEmail" className="label">
            Email
          </label>
          <input
            id="regEmail"
            type="email"
            required
            autoComplete="email"
            className="input"
            placeholder="you@company.ru"
            value={form.email}
            onChange={set('email')}
          />
        </div>
        <div>
          <label htmlFor="regPassword" className="label">
            Пароль
          </label>
          <input
            id="regPassword"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            className="input"
            placeholder="Минимум 8 символов"
            value={form.password}
            onChange={set('password')}
          />
        </div>
        <div>
          <label htmlFor="businessName" className="label">
            Название компании
          </label>
          <input
            id="businessName"
            type="text"
            required
            className="input"
            placeholder="Prime Wash"
            value={form.businessName}
            onChange={set('businessName')}
          />
        </div>
        <div>
          <span className="label">Тип бизнеса</span>
          <div className="grid grid-cols-3 gap-2">
            {businessTypes.map(({ value, label, icon: Icon }) => (
              <button
                key={value}
                type="button"
                onClick={() => setForm((f) => ({ ...f, businessType: value }))}
                className={`flex flex-col items-center gap-1.5 rounded-xl border px-3 py-3 text-xs font-medium transition-all duration-150 ${
                  form.businessType === value
                    ? 'border-ink-950 bg-ink-950 text-white shadow-md'
                    : 'border-ink-200 bg-white text-ink-600 hover:border-ink-300'
                }`}
              >
                <Icon className="h-4.5 w-4.5" />
                {label}
              </button>
            ))}
          </div>
        </div>
        <SubmitButton submitting={submitting}>Создать аккаунт</SubmitButton>
        <p className="text-xs leading-relaxed text-ink-400">
          Регистрируясь, вы соглашаетесь с условиями использования платформы AutoFlow.
        </p>
      </form>
    </AuthShell>
  );
}
