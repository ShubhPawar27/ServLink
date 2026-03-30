import { Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { useAuth } from './context/AuthContext';

// Layout Components
import Navbar from './components/common/Navbar';
import Footer from './components/common/Footer';
import LoadingSpinner from './components/common/LoadingSpinner';
import ProtectedRoute from './components/common/ProtectedRoute';

// Pages
import HomePage from './pages/HomePage';
import GradientLandingPage from './pages/GradientLandingPage';
import InfoPage from './pages/InfoPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ProvidersPage from './pages/ProvidersPage';
import ProviderDetailPage from './pages/ProviderDetailPage';
import BookingsPage from './pages/BookingsPage';
import DashboardPage from './pages/DashboardPage';
import AdminPage from './pages/AdminPage';

const App = () => {
  const { loading, isAuthenticated, user } = useAuth();

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <LoadingSpinner text="Loading ServLink..." />
      </div>
    );
  }

  return (
    <>
      <Navbar />
      <main className="main-content">
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<HomePage />} />
          <Route path="/gradient" element={<GradientLandingPage />} />
          <Route path="/info" element={<InfoPage />} />
          <Route path="/providers" element={<ProvidersPage />} />
          <Route path="/providers/:id" element={<ProviderDetailPage />} />

          {/* Auth Routes — redirect if already logged in */}
          <Route
            path="/login"
            element={
              isAuthenticated ? (
                user?.role === 'admin' ? <Navigate to="/admin" replace /> :
                user?.role === 'provider' ? <Navigate to="/dashboard" replace /> :
                <Navigate to="/" replace />
              ) : <LoginPage />
            }
          />
          <Route
            path="/register"
            element={
              isAuthenticated ? (
                user?.role === 'provider' ? <Navigate to="/dashboard" replace /> :
                <Navigate to="/" replace />
              ) : <RegisterPage />
            }
          />

          {/* Protected: User or Provider — My Bookings */}
          <Route
            path="/bookings"
            element={
              <ProtectedRoute allowedRoles={['user', 'provider']}>
                <BookingsPage />
              </ProtectedRoute>
            }
          />

          {/* Protected: Provider Only — Dashboard */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute allowedRoles={['provider']}>
                <DashboardPage />
              </ProtectedRoute>
            }
          />

          {/* Protected: Admin Only — Admin Panel */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminPage />
              </ProtectedRoute>
            }
          />

          {/* Catch-all 404 */}
          <Route
            path="*"
            element={
              <div className="page-wrapper" style={{ textAlign: 'center', paddingTop: '6rem' }}>
                <div style={{ fontSize: '5rem', marginBottom: '1rem' }}>404</div>
                <h2 style={{ fontSize: '2rem', marginBottom: '1rem' }}>Page Not Found</h2>
                <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>
                  The page you're looking for doesn't exist.
                </p>
                <a href="/" className="btn btn-primary">Go Home</a>
              </div>
            }
          />
        </Routes>
      </main>
      <Footer />

      {/* Global Toast Notifications */}
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3500,
          style: {
            background: 'var(--bg-card)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '12px',
            padding: '12px 16px',
            fontFamily: 'var(--font-sans)',
            fontSize: '0.875rem',
            boxShadow: 'var(--shadow-lg)',
          },
          success: {
            iconTheme: { primary: '#10b981', secondary: 'white' },
          },
          error: {
            iconTheme: { primary: '#ef4444', secondary: 'white' },
          },
        }}
      />
    </>
  );
};

export default App;
