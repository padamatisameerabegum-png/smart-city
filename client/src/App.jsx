import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { ProtectedRoute } from './components/ProtectedRoute.jsx';
import { getDashboardRoute, ROLES } from './constants/roles.js';
import { LoginPage } from './pages/LoginPage.jsx';
import { RegisterPage } from './pages/RegisterPage.jsx';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage.jsx';
import { GovAccessRequestPage } from './pages/GovAccessRequestPage.jsx';
import { CitizenDashboard } from './pages/dashboards/CitizenDashboard.jsx';
import { AdminDashboard } from './pages/dashboards/AdminDashboard.jsx';
import { CommissionerDashboard } from './pages/dashboards/CommissionerDashboard.jsx';
import { OfficerDashboard } from './pages/dashboards/OfficerDashboard.jsx';
import { DepartmentDashboard } from './pages/dashboards/DepartmentDashboard.jsx';

function RootRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user) return <Navigate to={getDashboardRoute(user.role)} replace />;
  return <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<RootRedirect />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/request-government-access" element={<GovAccessRequestPage />} />

          {/* Strictly Role-Protected Dashboards */}
          <Route
            path="/dashboard/citizen"
            element={
              <ProtectedRoute allowedRoles={[ROLES.CITIZEN]}>
                <CitizenDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/admin"
            element={
              <ProtectedRoute allowedRoles={[ROLES.GOV_ADMIN]}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/commissioner"
            element={
              <ProtectedRoute allowedRoles={[ROLES.MUNICIPAL_COMMISSIONER]}>
                <CommissionerDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/officer"
            element={
              <ProtectedRoute allowedRoles={[ROLES.MUNICIPAL_OFFICER]}>
                <OfficerDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/traffic"
            element={
              <ProtectedRoute allowedRoles={[ROLES.TRAFFIC_DEPT]}>
                <DepartmentDashboard department="TRAFFIC" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/sanitation"
            element={
              <ProtectedRoute allowedRoles={[ROLES.SANITATION_DEPT]}>
                <DepartmentDashboard department="SANITATION" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/water"
            element={
              <ProtectedRoute allowedRoles={[ROLES.WATER_DEPT]}>
                <DepartmentDashboard department="WATER" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/electricity"
            element={
              <ProtectedRoute allowedRoles={[ROLES.ELECTRICITY_DEPT]}>
                <DepartmentDashboard department="ELECTRICITY" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/pwd"
            element={
              <ProtectedRoute allowedRoles={[ROLES.PWD_DEPT]}>
                <DepartmentDashboard department="PWD" />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<RootRedirect />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
