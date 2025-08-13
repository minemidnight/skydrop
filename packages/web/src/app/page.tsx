import MapLeaflet from '@/components/MapLeafletDynamic';
import { Button } from '@/components/ui/button';
import { getCurrentUser } from '@/lib/session';

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // Consume searchParams to avoid unused variable warning
  await searchParams;
  // We'll let the client components handle data fetching for better performance
  // This reduces the server-side data load and enables better caching

  // Generate homepage structured data
  const websiteStructuredData = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'SkyDrop Directory',
    description:
      'Discover and compare skydiving dropzones around the world. Find tandem jumps, AFF training, pricing, reviews, and more.',
    url: process.env.NEXT_PUBLIC_BASE_URL || 'https://skydrop.directory',
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${process.env.NEXT_PUBLIC_BASE_URL || 'https://skydrop.directory'}/?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
    publisher: {
      '@type': 'Organization',
      '@id': '#organization',
      name: 'SkyDrop Directory',
      description: 'Global directory of skydiving dropzones and facilities',
      url: process.env.NEXT_PUBLIC_BASE_URL || 'https://skydrop.directory',
    },
  };

  const organizationStructuredData = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': '#organization',
    name: 'SkyDrop Directory',
    description:
      "The world's most comprehensive directory of skydiving dropzones, featuring detailed information about facilities, pricing, training programs, and user reviews.",
    url: process.env.NEXT_PUBLIC_BASE_URL || 'https://skydrop.directory',
    logo: `${process.env.NEXT_PUBLIC_BASE_URL || 'https://skydrop.directory'}/logo.png`,
    foundingDate: '2024',
    knowsAbout: [
      'Skydiving',
      'Tandem Jumping',
      'AFF Training',
      'Indoor Wind Tunnels',
      'Parachuting',
      'Dropzone Directory',
    ],
    areaServed: 'Worldwide',
    serviceType: 'Travel Directory',
  };

  return (
    <>
      {/* Homepage Structured Data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(websiteStructuredData),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(organizationStructuredData),
        }}
      />

      <div className="container mx-auto max-w-6xl px-4 py-6">
        <section className="relative isolate overflow-hidden rounded-2xl bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-600 p-8 md:p-10 text-white mb-8">
          <div
            className="pointer-events-none absolute inset-0 opacity-20"
            aria-hidden="true"
          />
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="max-w-2xl">
              <h1
                className="text-3xl md:text-5xl font-extrabold tracking-tight"
                id="page-title"
              >
                Discover the best skydiving dropzones worldwide
              </h1>
              <p className="mt-3 text-sm md:text-base text-indigo-100">
                Compare prices, facilities, training programs, weather, reviews
                and more. Plan your next jump with confidence.
              </p>
              <div className="mt-6 flex flex-col sm:flex-row gap-3">
                <Button asChild>
                  <a
                    href="/directory"
                    aria-label="Browse the global dropzone directory"
                  >
                    Open Directory
                  </a>
                </Button>
                <Button asChild variant="secondary">
                  <a href="/trip-planner" aria-label="Plan a skydiving trip">
                    Plan a Trip
                  </a>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="border-white/40 text-white hover:bg-white/10"
                >
                  <a href="/submit" aria-label="Submit or claim your dropzone">
                    Submit Dropzone
                  </a>
                </Button>
              </div>
            </div>
          </div>
        </section>
        <div
          className="mb-2 text-xs text-zinc-500"
          role="region"
          aria-label="User account actions"
        >
          {/* SSR fetch session to encourage merge after login */}
          {(await getCurrentUser()) ? (
            <form
              action={async () => {
                'use server';
                await fetch('/api/auth/merge-session', { method: 'POST' });
              }}
            >
              <button
                className="underline hover:text-zinc-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-1"
                aria-label="Merge any saved dropzones from guest session into your account"
              >
                Merge any guest saved items into your account
              </button>
            </form>
          ) : null}
        </div>

        <section aria-labelledby="map-heading" className="mb-10">
          <h2 id="map-heading" className="sr-only">
            Interactive map of dropzones
          </h2>
          <MapLeaflet />
          <div className="mt-3 flex gap-3">
            <Button asChild>
              <a href="/directory">Open Directory</a>
            </Button>
            <Button
              asChild
              variant="outline"
              className="border-blue-200 text-blue-700 hover:bg-blue-50"
            >
              <a href="/tunnels">View Tunnels</a>
            </Button>
          </div>
        </section>

        <section aria-labelledby="highlights-heading" className="mt-10">
          <h2 id="highlights-heading" className="text-lg font-semibold mb-2">
            Quick Filters
          </h2>
          <p className="text-sm text-zinc-600 mb-4">
            Find exactly what you're looking for with these popular searches.
          </p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <a
              href="/tandem"
              className="rounded-lg border bg-white p-4 hover:shadow-sm hover:border-blue-300 transition-all"
            >
              <div className="font-medium text-blue-600">First Timers</div>
              <div className="text-xs text-gray-600 mt-1">
                Tandem jump guide
              </div>
            </a>
            <a
              href="/directory?tandem=true"
              className="rounded-lg border bg-white p-4 hover:shadow-sm hover:border-blue-300 transition-all"
            >
              <div className="font-medium">Tandem Available</div>
              <div className="text-xs text-gray-600 mt-1">
                Dropzones with tandem
              </div>
            </a>
            <a
              href="/directory?hasGroupDiscount=true"
              className="rounded-lg border bg-white p-4 hover:shadow-sm hover:border-blue-300 transition-all"
            >
              <div className="font-medium">Group Discounts</div>
              <div className="text-xs text-gray-600 mt-1">
                Save with friends
              </div>
            </a>
            <a
              href="/directory?isYearRound=true"
              className="rounded-lg border bg-white p-4 hover:shadow-sm hover:border-blue-300 transition-all"
            >
              <div className="font-medium">Year-round</div>
              <div className="text-xs text-gray-600 mt-1">Always open</div>
            </a>
            <a
              href="/directory?hasAff=true"
              className="rounded-lg border bg-white p-4 hover:shadow-sm hover:border-blue-300 transition-all"
            >
              <div className="font-medium">AFF Training</div>
              <div className="text-xs text-gray-600 mt-1">Learn to skydive</div>
            </a>
            <a
              href="/directory?sort=rating"
              className="rounded-lg border bg-white p-4 hover:shadow-sm hover:border-blue-300 transition-all"
            >
              <div className="font-medium">Top Rated</div>
              <div className="text-xs text-gray-600 mt-1">Best reviewed</div>
            </a>
            <a
              href="/tunnels"
              className="rounded-lg border bg-white p-4 hover:shadow-sm hover:border-blue-300 transition-all"
            >
              <div className="font-medium">Indoor Tunnels</div>
              <div className="text-xs text-gray-600 mt-1">Practice indoors</div>
            </a>
            <a
              href="/trip-planner"
              className="rounded-lg border bg-white p-4 hover:shadow-sm hover:border-blue-300 transition-all"
            >
              <div className="font-medium">Plan a Trip</div>
              <div className="text-xs text-gray-600 mt-1">Trip calculator</div>
            </a>
          </div>
        </section>
      </div>
    </>
  );
}
