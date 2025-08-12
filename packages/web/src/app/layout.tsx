import type { Metadata } from 'next';
import './globals.css';
import CurrencyProvider from '@/components/CurrencyProvider';
import CurrencyToggle from '@/components/CurrencyToggle';
import PWAProvider from '@/components/PWAProvider';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/next';
import PerformanceProvider from '@/components/PerformanceProvider';

// 2025 Best Practice: Always set metadataBase to prevent warnings
const baseUrl = process.env.NEXT_PUBLIC_BASE_URL
  ? new URL(process.env.NEXT_PUBLIC_BASE_URL)
  : new URL('http://localhost:47200'); // Fallback for development

export const metadata: Metadata = {
  title: {
    template: '%s | SkyDrop Directory',
    default: 'SkyDrop Directory - Find Skydiving Dropzones Worldwide',
  },
  description:
    'Discover and compare skydiving dropzones around the world. Find tandem jumps, AFF training, indoor tunnels, pricing, reviews, and more. Your ultimate guide to skydiving destinations.',
  keywords: [
    'skydiving',
    'tandem jump',
    'dropzone',
    'parachuting',
    'AFF training',
    'indoor tunnel',
    'skydiving directory',
    'skydiving locations',
    'skydiving prices',
    'skydiving reviews',
  ],
  authors: [{ name: 'SkyDrop Team' }],
  creator: 'SkyDrop Directory',
  publisher: 'SkyDrop Directory',
  metadataBase: baseUrl,
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'SkyDrop Directory',
    startupImage: [
      '/icons/apple-touch-startup-image-768x1004.png',
      {
        url: '/icons/apple-touch-startup-image-1536x2008.png',
        media: '(device-width: 768px) and (device-height: 1024px)',
      },
    ],
  },
  alternates: {
    canonical: '/',
    languages: {
      'en-US': '/en-US',
      en: '/en',
    },
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    title: 'SkyDrop Directory - Find Skydiving Dropzones Worldwide',
    description:
      'Discover and compare skydiving dropzones around the world. Find tandem jumps, AFF training, pricing, reviews, and more.',
    siteName: 'SkyDrop Directory',
    url: '/',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'SkyDrop Directory - Skydiving Dropzones Worldwide',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    site: '@skydrop',
    creator: '@skydrop',
    title: 'SkyDrop Directory - Find Skydiving Dropzones Worldwide',
    description:
      'Discover and compare skydiving dropzones around the world. Find tandem jumps, AFF training, pricing, reviews, and more.',
    images: ['/twitter-image.jpg'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  category: 'Sports & Recreation',
  classification: 'Skydiving Directory',
  other: {
    'google-site-verification': process.env.GOOGLE_SITE_VERIFICATION || '',
    'msvalidate.01': process.env.BING_SITE_VERIFICATION || '',
    'mobile-web-app-capable': 'yes',
    'apple-mobile-web-app-capable': 'yes',
    'apple-mobile-web-app-status-bar-style': 'black-translucent',
    'apple-mobile-web-app-title': 'SkyDrop',
    'application-name': 'SkyDrop',
    'msapplication-TileColor': '#2563eb',
    'msapplication-config': '/browserconfig.xml',
    'theme-color': '#2563eb',
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full bg-zinc-50 text-zinc-900 antialiased dark:bg-zinc-950 dark:text-zinc-50">
        <PerformanceProvider>
          <PWAProvider>
            <CurrencyProvider>
              <header
                role="banner"
                className="sticky top-0 z-40 border-b bg-white/70 backdrop-blur supports-[backdrop-filter]:bg-white/60 dark:bg-zinc-900/70"
                aria-label="Site header"
              >
                <div className="mx-auto max-w-6xl px-4 py-3">
                  <nav
                    className="flex items-center justify-between gap-4"
                    aria-label="Primary navigation"
                  >
                    <a
                      href="/"
                      className="inline-flex items-center gap-2 font-semibold text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 rounded"
                      aria-label="SkyDrop - Global dropzone directory"
                    >
                      <span
                        className="inline-block h-6 w-6 rounded bg-blue-600"
                        aria-hidden="true"
                      />
                      <span>SkyDrop</span>
                    </a>
                    <div
                      className="hidden md:flex items-center gap-6 text-sm text-zinc-600 dark:text-zinc-300"
                      role="menubar"
                    >
                      <a
                        role="menuitem"
                        href="/for-dropzones"
                        className="hover:text-zinc-900 dark:hover:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-blue-500 rounded px-1 py-0.5"
                      >
                        For Dropzones
                      </a>
                      <a
                        role="menuitem"
                        href="/subscribe"
                        className="hover:text-zinc-900 dark:hover:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-blue-500 rounded px-1 py-0.5"
                      >
                        Pricing
                      </a>
                      <a
                        role="menuitem"
                        href="/submit"
                        className="hover:text-zinc-900 dark:hover:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-blue-500 rounded px-1 py-0.5"
                      >
                        Submit DZ
                      </a>
                    </div>
                    <div className="flex items-center gap-3">
                      <CurrencyToggle />
                      <a
                        href="/subscribe"
                        className="hidden sm:inline-flex items-center justify-center rounded-md bg-blue-600 px-3 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
                        aria-label="Upgrade to premium features"
                      >
                        Get Premium
                      </a>
                    </div>
                  </nav>
                </div>
              </header>
              <div
                role="main"
                id="main-content"
                className="min-h-[calc(100vh-120px)]"
              >
                {children}
              </div>
            </CurrencyProvider>
          </PWAProvider>
        </PerformanceProvider>
        <footer
          role="contentinfo"
          className="mt-10 border-t py-6 text-center text-xs text-zinc-500"
          aria-label="Site footer"
        >
          © {new Date().getFullYear()} SkyDrop ·{' '}
          <a
            className="underline hover:text-zinc-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
            href="/privacy"
            aria-label="Privacy policy"
          >
            Privacy
          </a>{' '}
          ·{' '}
          <a
            className="underline hover:text-zinc-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
            href="/terms"
            aria-label="Terms of service"
          >
            Terms
          </a>
        </footer>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
