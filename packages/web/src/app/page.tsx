import SearchFilters from '@/components/SearchFilters';
import MapLeaflet from '@/components/MapLeaflet';
import PaginatedDropzoneList from '@/components/PaginatedDropzoneList';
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
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-2xl font-bold" id="page-title">
            {process.env.NEXT_PUBLIC_SITE_NAME ?? 'SkyDrop Directory'}
          </h1>
          <a
            href="/submit"
            className="bg-blue-600 text-white px-3 py-1 rounded text-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
            aria-label="Submit a new dropzone to the directory"
          >
            Submit Dropzone
          </a>
        </div>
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

        <section aria-labelledby="search-heading" className="mb-6">
          <h2 id="search-heading" className="sr-only">
            Search and filter dropzones
          </h2>
          <SearchFilters />
        </section>

        <section aria-labelledby="map-heading" className="mb-6">
          <h2 id="map-heading" className="sr-only">
            Interactive map of dropzones
          </h2>
          <MapLeaflet />
        </section>

        <section aria-labelledby="results-heading">
          <h2 id="results-heading" className="sr-only">
            Dropzone search results
          </h2>
          <PaginatedDropzoneList />
        </section>
      </div>
    </>
  );
}
