import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Navbar } from './components/layout/Navbar';
import { LiveChargingModal } from './components/charging/LiveChargingModal';
import { HomePage } from './pages/HomePage';
import { ExplorePage } from './pages/ExplorePage';
import { StationsListPage } from './pages/StationsListPage';
import { TripPlannerPage } from './pages/TripPlannerPage';
import { EcoImpactPage } from './pages/EcoImpactPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { SuperAdminPage } from './pages/SuperAdminPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { useAuthStore } from './store/authStore';
import { useChargingStore } from './store/chargingStore';

const ProtectedRoute: React.FC<{
  children: React.ReactNode;
  allowedRoles?: ('SUPER_ADMIN' | 'ADMIN' | 'USER')[];
}> = ({ children, allowedRoles }) => {
  const { user, isAuthenticated, isLoading } = useAuthStore();

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-voltix-muted">
          <div className="w-4 h-4 border-2 border-voltix-primary border-t-transparent rounded-full animate-spin" />
          <span>Loading workspace...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};

const AppShell: React.FC = () => {
  const location = useLocation();
  const isAuthPage = location.pathname === '/login' || location.pathname === '/register';
  const isMapFullBleed = location.pathname === '/' || location.pathname === '/explore';

  if (isAuthPage) {
    return (
      <div className="min-h-screen bg-voltix-bg text-voltix-text flex flex-col">
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Routes>
      </div>
    );
  }

  return (
    <div
      className={`${
        isMapFullBleed ? 'h-[100dvh] overflow-hidden' : 'min-h-screen'
      } bg-voltix-bg text-voltix-text flex flex-col md:flex-row`}
    >
      <Navbar />

      <main
        className={`flex-1 min-w-0 ${
          isMapFullBleed
            ? 'min-h-0 h-full overflow-hidden'
            : 'px-4 sm:px-8 lg:px-10 py-6 lg:py-8 max-w-[1280px] w-full'
        }`}
      >
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/explore" element={<ExplorePage />} />
          <Route path="/stations" element={<StationsListPage />} />
          <Route path="/trip-planner" element={<TripPlannerPage />} />

          {/* Driver Routes */}
          <Route
            path="/eco-impact"
            element={
              <ProtectedRoute allowedRoles={['USER']}>
                <EcoImpactPage />
              </ProtectedRoute>
            }
          />

          {/* Admin & Governance Routes */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={['ADMIN', 'SUPER_ADMIN']}>
                <AdminDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/super-admin"
            element={
              <ProtectedRoute allowedRoles={['SUPER_ADMIN']}>
                <SuperAdminPage />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      <LiveChargingModal />
    </div>
  );
};

export const App: React.FC = () => {
  const { initAuth, isAuthenticated, user } = useAuthStore();
  const { fetchActiveSession, clearActiveSession } = useChargingStore();

  useEffect(() => {
    void initAuth();
  }, []);

  useEffect(() => {
    if (isAuthenticated && user?.role === 'USER') {
      void fetchActiveSession();
    } else if (!isAuthenticated) {
      clearActiveSession();
    }
  }, [isAuthenticated, user?.id, user?.role]);

  return (
    <BrowserRouter>
      <AppShell />
    </BrowserRouter>
  );
};

export default App;
