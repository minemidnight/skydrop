import { Outlet, Navigate } from 'react-router-dom';

import { RouteErrorBoundary } from '~/components/ErrorBoundary';
import { LoadingPage } from '~/components/ui/loading';
import { useAuth } from '~/lib/auth';

export default function ProtectedLayout() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <LoadingPage text="Authenticating..." />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}

export function ErrorBoundary() {
  return <RouteErrorBoundary />;
}
