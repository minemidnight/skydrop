import { Toaster } from '@skydrop/ui';
import { Suspense } from 'react';
import {
  Await,
  defer,
  Links,
  Meta,
  Outlet,
  Scripts,
  useLoaderData,
  type LinksFunction,
  type LoaderFunctionArgs,
} from 'react-router-dom';

import { RouteErrorBoundary } from '~/components/ErrorBoundary';
import { Header } from '~/components/Header';
import { TopLoader } from '~/components/TopLoader';
import { AuthProvider, getSession, type User } from '~/lib/auth';
import { env } from '~/lib/env';
import './tailwind.css';

export const links: LinksFunction = () => [
  { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
  {
    rel: 'preconnect',
    href: 'https://fonts.gstatic.com',
    crossOrigin: 'anonymous',
  },
  {
    rel: 'stylesheet',
    href: 'https://fonts.googleapis.com/css2?family=Inter:ital,opsz,wght@0,14..32,100..900;1,14..32,100..900&display=swap',
  },
];

async function loadLocations() {
  try {
    const response = await fetch(`${env.VITE_API_URL}/api/dropzones/locations`);
    if (!response.ok) return {};
    const data = await response.json();
    return data.data ?? {};
  } catch {
    return {};
  }
}

export async function loader({ request }: LoaderFunctionArgs) {
  const sessionPromise = getSession(request);
  const locationsPromise = loadLocations();
  return defer({
    session: sessionPromise,
    locations: locationsPromise,
  });
}

// Add id to the root route for easy access with useRouteLoaderData
export const id = 'root';

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <Meta />
        <Links />
      </head>
      <body className="bg-gray-50 font-sans antialiased">
        {children}
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  const data = useLoaderData() as ReturnType<typeof loader>;

  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <Await resolve={data.session}>
        {session => (
          // Pass the resolved user directly to the AuthProvider
          <AuthProvider user={(session as { user: User | null }).user}>
            <div className="min-h-screen flex flex-col">
              <TopLoader />
              <Suspense fallback={<Header locations={{}} />}>
                <Await resolve={data.locations}>
                  {locations => <Header locations={locations} />}
                </Await>
              </Suspense>
              <main className="flex-grow">
                <Outlet />
              </main>
              <footer className="bg-gray-800 text-white">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 text-center">
                  <p className="text-base text-gray-400">
                    &copy; {new Date().getFullYear()} SkyDrop. All rights
                    reserved.
                  </p>
                </div>
              </footer>
              <Toaster />
            </div>
          </AuthProvider>
        )}
      </Await>
    </Suspense>
  );
}

export function ErrorBoundary() {
  return <RouteErrorBoundary />;
}
