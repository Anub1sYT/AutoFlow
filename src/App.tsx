import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from '@/contexts/AuthContext';
import { RequireAuth } from '@/components/auth/RequireAuth';
import { LandingPage } from '@/pages/LandingPage';
import { LoginPage } from '@/pages/auth/LoginPage';
import { RegisterPage } from '@/pages/auth/RegisterPage';

const SuperAdminLayout = lazy(() =>
  import('@/pages/superadmin/SuperAdminShell').then((m) => ({ default: m.SuperAdminLayout }))
);
const SuperAdminOverview = lazy(() =>
  import('@/pages/superadmin/SuperAdminShell').then((m) => ({ default: m.SuperAdminOverview }))
);
const BusinessesAdminPage = lazy(() =>
  import('@/pages/superadmin/BusinessesAdminPage').then((m) => ({ default: m.BusinessesAdminPage }))
);
const UsersAdminPage = lazy(() =>
  import('@/pages/superadmin/UsersAdminPage').then((m) => ({ default: m.UsersAdminPage }))
);
const SubscriptionsAdminPage = lazy(() =>
  import('@/pages/superadmin/SubscriptionsAdminPage').then((m) => ({ default: m.SubscriptionsAdminPage }))
);
const DashboardLayout = lazy(() =>
  import('@/pages/dashboard/DashboardShell').then((m) => ({ default: m.DashboardLayout }))
);
const DashboardOverviewPage = lazy(() =>
  import('@/pages/dashboard/OverviewPage').then((m) => ({ default: m.DashboardOverviewPage }))
);
const CustomersPage = lazy(() =>
  import('@/pages/dashboard/CustomersPage').then((m) => ({ default: m.CustomersPage }))
);
const AppointmentsPage = lazy(() =>
  import('@/pages/dashboard/AppointmentsPage').then((m) => ({ default: m.AppointmentsPage }))
);
const ServicesPage = lazy(() =>
  import('@/pages/dashboard/ServicesPage').then((m) => ({ default: m.ServicesPage }))
);
const SettingsPage = lazy(() =>
  import('@/pages/dashboard/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);
const BusinessPublicPage = lazy(() =>
  import('@/pages/public/BusinessPublicPage').then((m) => ({ default: m.BusinessPublicPage }))
);
const BookingPage = lazy(() =>
  import('@/pages/public/BookingPage').then((m) => ({ default: m.BookingPage }))
);

function LazyFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8F8F6]">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#1765E8] border-t-transparent" />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Suspense fallback={<LazyFallback />}>
          <Routes>
            {/* Public */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/business/:slug" element={<BusinessPublicPage />} />
            <Route path="/business/:slug/booking" element={<BookingPage />} />

            {/* Super Admin */}
            <Route
              path="/super-admin"
              element={
                <RequireAuth role="super_admin">
                  <SuperAdminLayout>
                    <SuperAdminOverview />
                  </SuperAdminLayout>
                </RequireAuth>
              }
            />
            <Route
              path="/super-admin/businesses"
              element={
                <RequireAuth role="super_admin">
                  <SuperAdminLayout>
                    <BusinessesAdminPage />
                  </SuperAdminLayout>
                </RequireAuth>
              }
            />
            <Route
              path="/super-admin/users"
              element={
                <RequireAuth role="super_admin">
                  <SuperAdminLayout>
                    <UsersAdminPage />
                  </SuperAdminLayout>
                </RequireAuth>
              }
            />
            <Route
              path="/super-admin/subscriptions"
              element={
                <RequireAuth role="super_admin">
                  <SuperAdminLayout>
                    <SubscriptionsAdminPage />
                  </SuperAdminLayout>
                </RequireAuth>
              }
            />

            {/* Business Owner */}
            <Route
              path="/dashboard"
              element={
                <RequireAuth role="business_owner">
                  <DashboardLayout>
                    <DashboardOverviewPage />
                  </DashboardLayout>
                </RequireAuth>
              }
            />
            <Route
              path="/dashboard/appointments"
              element={
                <RequireAuth role="business_owner">
                  <DashboardLayout>
                    <AppointmentsPage />
                  </DashboardLayout>
                </RequireAuth>
              }
            />
            <Route
              path="/dashboard/customers"
              element={
                <RequireAuth role="business_owner">
                  <DashboardLayout>
                    <CustomersPage />
                  </DashboardLayout>
                </RequireAuth>
              }
            />
            <Route
              path="/dashboard/services"
              element={
                <RequireAuth role="business_owner">
                  <DashboardLayout>
                    <ServicesPage />
                  </DashboardLayout>
                </RequireAuth>
              }
            />
            <Route
              path="/dashboard/settings"
              element={
                <RequireAuth role="business_owner">
                  <DashboardLayout>
                    <SettingsPage />
                  </DashboardLayout>
                </RequireAuth>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
}
