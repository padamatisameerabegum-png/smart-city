import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { getDashboardRoute, getRoleMeta } from '../constants/roles.js';
import { ShieldAlert, Loader2 } from 'lucide-react';
import { Link } from 'react-router-dom';

export function ProtectedRoute({ allowedRoles, children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3 text-navy-800">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
          <p className="text-sm font-medium">Verifying authorized session...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    const userHome = getDashboardRoute(user.role);
    const meta = getRoleMeta(user.role);
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100 p-6">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-card border border-slate-200 p-8 text-center">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mb-4">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <h1 className="text-xl font-bold text-navy-900">Unauthorized Dashboard Access</h1>
          <p className="text-sm text-slate-600 mt-2">
            Your authorized role is <strong className="text-navy-900">{meta.label}</strong>. You do
            not have permission to open this dashboard.
          </p>
          <Link
            to={userHome}
            className="mt-6 inline-flex items-center justify-center w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition"
          >
            Go to My Authorized Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return children;
}
