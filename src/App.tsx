import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from '@/contexts/AuthContext';
import { RequireAuth } from '@/components/auth/RequireAuth';
import { LandingPage } from '@/pages/LandingPage';
import { LoginPage } from '@/pages/auth/LoginPage';
import { RegisterPage } from '@/pages/auth/RegisterPage';
import { SuperAdminLayout, SuperAdminOverview } from '@/pages/superadmin/SuperAdminShell';
import { BusinessesAdminPage } from '@/pages/superadmin/BusinessesAdminPage';
import { UsersAdminPage } from '@/pages/superadmin/UsersAdminPage';
import { SubscriptionsAdminPage } from '@/pages/superadmin/SubscriptionsAdminPage';
import { DashboardLayout } from '@/pages/dashboard/DashboardShell';
import { DashboardOverviewPage } from '@/pages/dashboard/OverviewPage';
import { AppointmentsPage } from '@/pages/dashboard/AppointmentsPage';
import { ServicesPage } from '@/pages/dashboard/ServicesPage';
import { SettingsPage } from '@/pages/dashboard/SettingsPage';
import { BusinessPublicPage } from '@/pages/public/BusinessPublicPage';
import { BookingPage } from '@/pages/public/BookingPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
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
      </BrowserRouter>
    </AuthProvider>
  );
}
