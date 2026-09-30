import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Navbar, Footer } from './components/layout/Navbar';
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

// Protected Route wrapper
const ProtectedRoute: React.FC<{
  children: React.ReactNode;
  allowedRoles?: ('SUPER_ADMIN' | 'ADMIN' | 'USER')[];
}> = ({ children, allowedRoles }) => {
  const { user, isAuthenticated, isLoading } = useAuthStore();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-voltix-bg text-voltix-primary">
        <div className="flex flex-col items-center space-y-3">
          <div className="w-8 h-8 border-2 border-voltix-primary border-t-transparent rounded-full animate-spin" />
          <span className="text-xs font-bold uppercase tracking-wider text-voltix-dim">
            Loading Voltix Network...
          </span>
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

export const App: React.FC = () => {
  const { initAuth } = useAuthStore();
  const { fetchActiveSession } = useChargingStore();

  useEffect(() => {
    initAuth();
    fetchActiveSession();
  }, []);

  return (
    <BrowserRouter>
      <div className="min-h-screen flex flex-col bg-voltix-bg text-voltix-text selection:bg-voltix-primary/20 selection:text-voltix-primary">
        <Navbar />

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/explore" element={<ExplorePage />} />
            <Route path="/stations" element={<StationsListPage />} />
            {/* Driver Only Routes */}
            <Route
              path="/trip-planner"
              element={
                <ProtectedRoute allowedRoles={['USER']}>
                  <TripPlannerPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/eco-impact"
              element={
                <ProtectedRoute allowedRoles={['USER']}>
                  <EcoImpactPage />
                </ProtectedRoute>
              }
            />

            {/* Role Restricted Routes */}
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

            {/* Auth */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>

        <Footer />

        {/* Global Charging Simulator Modal */}
        <LiveChargingModal />
      </div>
    </BrowserRouter>
  );
};

export default App;
