import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import ProfessorDashboard from './pages/ProfessorDashboard';
import AdminDashboard from './pages/AdminDashboard';

function App() {
  const isAuthenticated = () => {
    return localStorage.getItem('user') !== null || localStorage.getItem('token') !== null;
  };

  const getUserRole = () => {
    return localStorage.getItem('role');
  };

  const ProtectedRoute = ({ children, allowedRoles }) => {
    if (!isAuthenticated()) {
      return <Navigate to="/login" />;
    }

    const role = getUserRole();
    if (allowedRoles && !allowedRoles.includes(role)) {
      return <Navigate to={
        role === 'admin' ? '/admin-dashboard' :
          role === 'professor' ? '/professor-dashboard' : '/dashboard'
      } />;
    }

    return children;
  };

  const handleLogout = () => {
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    window.location.href = '/login';
  };

  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />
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
        <Route
          path="/"
          element={
            isAuthenticated()
              ? <Navigate to={
                getUserRole() === 'admin' ? '/admin-dashboard' :
                  getUserRole() === 'professor' ? '/professor-dashboard' : '/dashboard'
              } />
              : <Navigate to="/login" />
          }
        />
        <Route path="*" element={<Navigate to="/login" />} />
      </Routes>
    </Router>
  );
}

export default App;
