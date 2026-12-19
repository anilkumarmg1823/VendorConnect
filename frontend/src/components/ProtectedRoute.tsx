import { Navigate, useLocation } from 'react-router-dom';
import { useAppSelector } from '@/hooks/useRedux';
import { LoadingSpinner } from '@/components/ui/states';
import type { Role } from '@/types';

interface ProtectedRouteProps {
  allowedRoles?: Role[];
  children: React.ReactNode;
}

export function ProtectedRoute({ allowedRoles, children }: ProtectedRouteProps) {
  const { user, initialized, token } = useAppSelector((state) => state.auth);
  const location = useLocation();

  if (token && !initialized) {
    return <LoadingSpinner label="Verifying your session..." className="min-h-[60vh]" />;
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    const redirectPath =
      user.role === 'ADMIN' ? '/admin' : user.role === 'VENDOR' ? '/vendor' : '/customer';
    return <Navigate to={redirectPath} replace />;
  }

  return <>{children}</>;
}
