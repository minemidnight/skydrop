import { useEffect, useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';

import { RouteErrorBoundary } from '~/components/ErrorBoundary';
import { LoadingPage } from '~/components/ui/loading';
import { env } from '~/lib/env';

export default function ProtectedLayout() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const response = await fetch(`${env.VITE_API_URL}/api/auth/session`, {
          credentials: 'include',
        });

        if (response.ok) {
          const data = await response.json();
          if (data.user) {
            setIsAuthenticated(true);
          } else {
            setIsAuthenticated(false);
            navigate('/login');
          }
        } else {
          setIsAuthenticated(false);
          navigate('/login');
        }
      } catch (error) {
        console.error('Failed to check auth:', error);
        setIsAuthenticated(false);
        navigate('/login');
      }
    };

    checkAuth();
  }, [navigate]);

  if (isAuthenticated === null) {
    return <LoadingPage />;
  }

  return <Outlet />;
}

export function ErrorBoundary() {
  return <RouteErrorBoundary />;
}
