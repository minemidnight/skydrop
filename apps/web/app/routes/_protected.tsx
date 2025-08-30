import {
  Outlet,
  redirect,
  useRouteLoaderData,
  type LoaderFunctionArgs,
} from 'react-router-dom';

import { RouteErrorBoundary } from '~/components/ErrorBoundary';
import { LoadingPage } from '~/components/ui/loading';
import type { User } from '~/lib/auth';

// This loader function runs on the server before rendering the route.
export async function loader({ context }: LoaderFunctionArgs) {
  // React Router's context allows us to access data from parent loaders.
  // We get the session promise that was initiated in the root loader.
  const { session } = context.rootLoaderData as {
    session: Promise<{ user: User | null }>;
  };

  const { user } = await session;

  // If there is no user, perform a server-side redirect to the login page.
  // The protected UI is never sent to the browser.
  if (!user) {
    return redirect('/login');
  }

  // If the user is authenticated, allow rendering to proceed.
  return null;
}

export default function ProtectedLayout() {
  // We can still show a loading state while child route data loads.
  const { state } = useRouteLoaderData('routes/_protected');

  if (state === 'loading') {
    return <LoadingPage />;
  }

  return <Outlet />;
}

export function ErrorBoundary() {
  return <RouteErrorBoundary />;
}
