import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppLayout } from './components/AppLayout';
import { LoadingSpinner } from './components/Feedback';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { RegisterPage } from './pages/RegisterPage';
import { DonorDashboard } from './pages/DonorDashboard';
import { NgoDashboard } from './pages/NgoDashboard';
import { AdminDashboard } from './pages/AdminDashboard';
import { PickupsPage } from './pages/PickupsPage';
import { ImpactDashboardPage } from './pages/ImpactDashboardPage';
import { DonationDetailPage } from './pages/DonationDetailPage';

function HomeRoute() {
  const { user, loading, isAuthenticated } = useAuth();
  if (loading) return <LoadingSpinner label="Starting FoodBridge..." />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (user.role === 'admin') return <Navigate to="/admin" replace />;
  if (user.role === 'ngo') return <Navigate to="/ngo" replace />;
  return <Navigate to="/donor" replace />;
}

function ProtectedRoute({ roles, children }) {
  const { user, loading, isAuthenticated } = useAuth();
  if (loading) return <LoadingSpinner label="Verifying session..." />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return <AppLayout>{children}</AppLayout>;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomeRoute />} />
          <Route path="/landing" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Donor Routes (restaurants, hotels, hostels, events, individuals) */}
          <Route
            path="/donor"
            element={
              <ProtectedRoute roles={['donor']}>
                <DonorDashboard section="overview" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/donor/events"
            element={
              <ProtectedRoute roles={['donor']}>
                <DonorDashboard section="events" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/donor/donations"
            element={
              <ProtectedRoute roles={['donor']}>
                <DonorDashboard section="donations" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/donor/requests"
            element={
              <ProtectedRoute roles={['donor']}>
                <DonorDashboard section="requests" />
              </ProtectedRoute>
            }
          />

          {/* NGO Routes */}
          <Route
            path="/ngo"
            element={
              <ProtectedRoute roles={['ngo']}>
                <NgoDashboard section="browse" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/ngo/requests"
            element={
              <ProtectedRoute roles={['ngo']}>
                <NgoDashboard section="requests" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/ngo/verification"
            element={
              <ProtectedRoute roles={['ngo']}>
                <NgoDashboard section="verification" />
              </ProtectedRoute>
            }
          />

          {/* Admin Routes */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute roles={['admin']}>
                <AdminDashboard section="verifications" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/users"
            element={
              <ProtectedRoute roles={['admin']}>
                <AdminDashboard section="users" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/donations"
            element={
              <ProtectedRoute roles={['admin']}>
                <AdminDashboard section="donations" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/audit-logs"
            element={
              <ProtectedRoute roles={['admin']}>
                <AdminDashboard section="audit" />
              </ProtectedRoute>
            }
          />

          {/* Shared Protected Routes */}
          <Route
            path="/pickups"
            element={
              <ProtectedRoute roles={['donor', 'ngo', 'admin']}>
                <PickupsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/impact"
            element={
              <ProtectedRoute roles={['donor', 'ngo', 'admin']}>
                <ImpactDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/donations/:id"
            element={
              <ProtectedRoute roles={['donor', 'ngo', 'admin']}>
                <DonationDetailPage />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
