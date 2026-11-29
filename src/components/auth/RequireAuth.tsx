import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Spinner } from '@/components/ui/Primitives';

interface RequireAuthProps {
  children: ReactNode;
  role?: 'super_admin' | 'business_owner';
}

export function RequireAuth({ children, role }: RequireAuthProps) {
  const { session, profile, loading } = useAuth();
  const location = useLocation();

  if (loading) return <Spinner label="Loading..." />;

  if (!session) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (role && profile?.role !== role && profile?.role !== 'super_admin') {
    return <Navigate to="/" replace />;
  }

  if (role === 'super_admin' && profile?.role !== 'super_admin') {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}
