import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import PublicLayout from './layouts/PublicLayout';
import DashboardLayout from './layouts/DashboardLayout';
import ProtectedRoute from './components/ProtectedRoute';
import PageLoader from './components/PageLoader';
import StatusBars from './components/StatusBars';
import { useStatus } from './context/StatusContext';
import { useAuth } from './context/AuthContext';

// Pages chargées à la demande : le site s'ouvre plus vite
const Landing = lazy(() => import('./pages/Landing'));
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const Pricing = lazy(() => import('./pages/Pricing'));
const Search = lazy(() => import('./pages/Search'));
const ArtisanProfile = lazy(() => import('./pages/ArtisanProfile'));
const Fil = lazy(() => import('./pages/Fil'));
const ClientDashboard = lazy(() => import('./pages/ClientDashboard'));
const ArtisanDashboard = lazy(() => import('./pages/ArtisanDashboard'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));
const VerifyEmail = lazy(() => import('./pages/VerifyEmail'));
const Guide = lazy(() => import('./pages/Guide'));
const TutorialsPublic = lazy(() => import('./pages/TutorialsPublic'));
const TutorialDetail = lazy(() => import('./pages/TutorialDetail'));
const Privacy = lazy(() => import('./pages/Privacy'));
const Terms = lazy(() => import('./pages/Terms'));
const Legal = lazy(() => import('./pages/Legal'));
const Cookies = lazy(() => import('./pages/Cookies'));
const NotFound = lazy(() => import('./pages/errors/NotFound'));
const Forbidden = lazy(() => import('./pages/errors/Forbidden'));
const Maintenance = lazy(() => import('./pages/errors/Maintenance'));

const CLIENT_TABS = ['bookings', 'demandes', 'messages', 'contacts', 'favorites', 'tutorials', 'subscription', 'profile', 'guide'];
const ARTISAN_TABS = ['bookings', 'demandes', 'messages', 'contacts', 'portfolio', 'tutorials', 'availability', 'stats', 'reviews', 'forum', 'profile', 'subscription', 'guide'];
const ADMIN_TABS = ['pending', 'kyc', 'users', 'bookings', 'litiges', 'categories', 'reviews', 'forum', 'tutorials', 'plans', 'billing', 'announcements', 'system', 'guide'];

const App = () => {
  const { maintenance, online } = useStatus();
  const { user, loading } = useAuth();
  const { pathname } = useLocation();

  // Arrêt d'urgence : tout le monde sauf l'administrateur voit la page de maintenance
  const blocked = maintenance.enabled && !loading && user?.role !== 'admin' && !['/login', '/forgot-password'].includes(pathname);

  return (
    <>
      <StatusBars />
      <Suspense fallback={<PageLoader />}>
        {/* Fond de marque commun : le motif bordeaux/crème est présent sur toutes les pages */}
        <div className="brand-surface min-h-screen">
        {blocked ? <Maintenance /> : (
          <Routes>
            <Route element={<PublicLayout />}>
              <Route path="/" element={<Landing />} />
              <Route path="/pricing" element={<Pricing />} />
              <Route path="/search" element={<Search />} />
              <Route path="/guide" element={<Guide />} />
              <Route path="/fil" element={<Fil />} />
              <Route path="/tutorials" element={<TutorialsPublic />} />
              <Route path="/tutorials/:id" element={<TutorialDetail />} />
              <Route path="/artisans/:id" element={<ArtisanProfile />} />
              <Route path="/privacy" element={<Privacy />} />
              <Route path="/terms" element={<Terms />} />
              <Route path="/legal" element={<Legal />} />
              <Route path="/cookies" element={<Cookies />} />
            </Route>

            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/verify-email" element={<VerifyEmail />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />

            <Route path="/dashboard" element={<ProtectedRoute allowedRoles={['client']}><DashboardLayout /></ProtectedRoute>}>
              <Route index element={<ClientDashboard />} />
              {CLIENT_TABS.map((t) => <Route key={t} path={t} element={<ClientDashboard />} />)}
            </Route>

            <Route path="/artisan/dashboard" element={<ProtectedRoute allowedRoles={['artisan']}><DashboardLayout /></ProtectedRoute>}>
              <Route index element={<ArtisanDashboard />} />
              {ARTISAN_TABS.map((t) => <Route key={t} path={t} element={<ArtisanDashboard />} />)}
            </Route>

            <Route path="/admin/dashboard" element={<ProtectedRoute allowedRoles={['admin']}><DashboardLayout /></ProtectedRoute>}>
              <Route index element={<AdminDashboard />} />
              {ADMIN_TABS.map((t) => <Route key={t} path={t} element={<AdminDashboard />} />)}
            </Route>

            <Route path="/403" element={<Forbidden />} />
            <Route path="/home" element={<Navigate to="/" replace />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        )}
        </div>
      </Suspense>
    </>
  );
};

export default App;
