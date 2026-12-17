import { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import LoadingSpinner from './components/LoadingSpinner';
import { clearSession } from './services/apiClient';
import { homeForRole } from './services/routes';

// Dashboards are code-split: a student never downloads the professor
// charts (recharts), which keeps the initial bundle small.
const Dashboard = lazy(() => import('./pages/Dashboard'));
const ProfessorDashboard = lazy(() => import('./pages/ProfessorDashboard'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));

const isAuthenticated = () =>
  localStorage.getItem('user') !== null || localStorage.getItem('token') !== null;

const getUserRole = () => localStorage.getItem('role') || 'student';

// Defined outside App so it is not recreated (and remounted) on every render.
function ProtectedRoute({ children, allowedRoles }) {
  if (!isAuthenticated()) return <Navigate to="/login" replace />;
  const role = getUserRole();
  if (allowedRoles && !allowedRoles.includes(role)) {
    return <Navigate to={homeForRole(role)} replace />;
  }
  return children;
}

function HomeRedirect() {
  return <Navigate to={isAuthenticated() ? homeForRole(getUserRole()) : '/login'} replace />;
}

function App() {
  const handleLogout = () => {
    clearSession();
    window.location.href = '/login';
  };

  return (
    <Router>
      <Suspense
        fallback={
          <div className="flex min-h-screen items-center justify-center bg-cream">
            <LoadingSpinner />
          </div>
        }
      >
        <Routes>
          <Route
            path="/login"
            element={isAuthenticated() ? <Navigate to={homeForRole(getUserRole())} replace /> : <Login />}
          />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute allowedRoles={['student']}>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/professor-dashboard"
            element={
              <ProtectedRoute allowedRoles={['professor']}>
                <ProfessorDashboard onLogout={handleLogout} />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin-dashboard"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminDashboard onLogout={handleLogout} />
              </ProtectedRoute>
            }
          />
          <Route path="/" element={<HomeRedirect />} />
          {/* Unknown URLs go home (then to the right dashboard), not to a login loop. */}
          <Route path="*" element={<HomeRedirect />} />
        </Routes>
      </Suspense>
    </Router>
  );
}

export default App;
