import { useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Gauge, LogOut, Menu, X } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

export interface NavItem {
  to: string;
  label: string;
  icon: ReactNode;
  end?: boolean;
}

interface AdminLayoutProps {
  navItems: NavItem[];
  footer?: ReactNode;
  children: ReactNode;
}

export function AdminLayout({ navItems, footer, children }: AdminLayoutProps) {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center gap-2 px-5">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-lime-400 text-ink-950">
          <Gauge className="h-4.5 w-4.5" />
        </span>
        <span className="font-display text-base font-bold tracking-tight text-white">AutoFlow</span>
      </div>

      <nav className="mt-3 flex-1 space-y-1 overflow-y-auto px-3 scrollbar-thin">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150 ${
                isActive
                  ? 'bg-white text-ink-950 shadow-sm'
                  : 'text-ink-400 hover:bg-white/5 hover:text-white'
              }`
            }
          >
            {item.icon}
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-white/10 p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="truncate text-sm font-medium text-white">
              {profile?.full_name || profile?.email || 'Профиль'}
            </div>
            <div className="truncate text-xs text-ink-400">{profile?.email}</div>
          </div>
          <button
            onClick={handleSignOut}
            className="rounded-lg p-2 text-ink-400 transition-colors hover:bg-white/10 hover:text-white"
            title="Выйти"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
        {footer}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-milk-100">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 bg-ink-950 lg:block">
        {sidebar}
      </aside>

      {/* Mobile top bar */}
      <div className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-ink-100 bg-ink-950 px-4 lg:hidden">
        <div className="flex items-center gap-2 text-white">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-lime-400 text-ink-950">
            <Gauge className="h-4 w-4" />
          </span>
          <span className="font-display font-bold">AutoFlow</span>
        </div>
        <button
          onClick={() => setMobileOpen((v) => !v)}
          className="rounded-lg p-2 text-ink-300 hover:text-white"
          aria-label="Меню"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 bg-ink-950/60 backdrop-blur-sm animate-fade-in"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 w-72 bg-ink-950 animate-scale-in">
            {sidebar}
          </aside>
        </div>
      )}

      <main className="px-4 py-6 sm:px-6 lg:ml-64 lg:px-10 lg:py-10">
        <div className="mx-auto max-w-6xl animate-fade-up">{children}</div>
      </main>
    </div>
  );
}
