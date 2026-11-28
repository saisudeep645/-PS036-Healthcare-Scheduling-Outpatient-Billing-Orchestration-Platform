import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ROLE_HOME } from '../roles';

/** Hides pages in the UI. The backend enforces the same rules on every API call. */
export default function ProtectedRoute({ roles, children }) {
  const { user } = useAuth();
  const loc = useLocation();
  // remember where the visitor was going (e.g. a booking page) so login can send them back
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname + loc.search }} />;
  // accounts created by an administrator must choose their own password first
  if (user.mustChangePassword && loc.pathname !== '/app/account') return <Navigate to="/app/account" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to={ROLE_HOME[user.role]} replace />;
  return children;
}
