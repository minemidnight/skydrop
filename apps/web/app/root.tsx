import { Toaster } from '@skydrop/ui';
import { Suspense } from 'react';
import {
  Links,
  Meta,
  Outlet,
  Scripts,
  type LinksFunction,
} from 'react-router-dom';


import { RouteErrorBoundary } from '~/components/ErrorBoundary';
import { Header } from '~/components/Header';
import { TopLoader } from '~/components/TopLoader';
import { AuthProvider } from '~/lib/auth';
import { initAnalytics } from '~/lib/analytics';
import './tailwind.css';

// Initialize analytics on client side
if (typeof window !== 'undefined') {
  initAnalytics();
}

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

// Root loader removed - locations are fetched client-side in Header component
// Session management moved to individual routes that need it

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
  return (
    <AuthProvider>
      <div className="min-h-screen flex flex-col">
        <TopLoader />
        <Suspense fallback={<Header locations={{}} />}>
          <Header locations={{}} />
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
  );
}

export function ErrorBoundary() {
  return <RouteErrorBoundary />;
}
