import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { AuthShell, useFormError, ErrorAlert, SubmitButton } from '@/components/auth/AuthShell';

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { error, submitting, submit } = useFormError();

  const from = (location.state as { from?: string } | null)?.from;

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    submit(async () => {
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (authError) throw authError;

      const role = data.user?.user_metadata?.role;
      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', data.user!.id)
        .maybeSingle();

      if (from) navigate(from, { replace: true });
      else if (profile?.role === 'super_admin' || role === 'super_admin')
        navigate('/super-admin', { replace: true });
      else navigate('/dashboard', { replace: true });
    });
  };

  return (
    <AuthShell
      title="Вход в аккаунт"
      subtitle="Продолжите управление своей компанией."
      footer={
        <>
          Ещё нет аккаунта?{' '}
          <Link to="/register" className="font-semibold text-ink-950 hover:underline">
            Зарегистрироваться
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-5">
        {error && <ErrorAlert message={error} />}
        <div>
          <label htmlFor="email" className="label">
            Email
          </label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            className="input"
            placeholder="you@company.ru"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="password" className="label">
            Пароль
          </label>
          <input
            id="password"
            type="password"
            required
            autoComplete="current-password"
            className="input"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <SubmitButton submitting={submitting}>Войти</SubmitButton>
      </form>
    </AuthShell>
  );
}
