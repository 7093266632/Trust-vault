import { Loader2, ShieldCheck } from 'lucide-react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useVault } from '../context/VaultContext';

export default function ProtectedRoute() {
  const { authUser, authLoading } = useVault();
  const location = useLocation();

  if (authLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 px-4 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-purple-600 text-white shadow-glow">
          <ShieldCheck className="h-6 w-6" />
        </div>
        <div className="mt-4 flex items-center gap-2 text-sm font-semibold text-navy-900">
          <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
          Verifying TrustVault session...
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Validating authentication cookie with the server
        </p>
      </div>
    );
  }

  if (!authUser) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
}
