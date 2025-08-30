import { Button, Card, cn } from '@skydrop/ui';
import { List, Map as MapIcon } from 'lucide-react';
import { Suspense } from 'react';
import {
  Await,
  defer,
  Link,
  useLoaderData,
  useSearchParams,
  type LoaderFunctionArgs,
} from 'react-router-dom';

import { DropzoneList, DropzoneListSkeleton } from '~/components/DropzoneList';
import { MapLeafletDynamic } from '~/components/MapLeafletDynamic';
import { SearchFilters } from '~/components/SearchFilters';
import {
  loadDropzones,
  loadMarkers,
  loadSavedDropzoneIds,
} from '~/lib/data-loaders';

export function meta() {
  return [
    { title: 'SkyDrop - Discover Amazing Dropzones' },
    {
      name: 'description',
      content: 'Find and book skydiving experiences at dropzones worldwide',
    },
  ];
}

export async function loader({ request }: LoaderFunctionArgs) {
  const url = new URL(request.url);
  const searchParams = url.searchParams;

  return defer({
    dropzones: loadDropzones(searchParams),
    markers: loadMarkers(searchParams),
    savedDropzoneIds: loadSavedDropzoneIds(request),
  });
}

export default function Home() {
  const data = useLoaderData() as Awaited<ReturnType<typeof loader>>;
  const [searchParams] = useSearchParams();
  const view = searchParams.get('view') === 'map' ? 'map' : 'list';

  // Helper to preserve existing search params when changing view
  const getToggleLink = (newView: 'list' | 'map') => {
    const newParams = new URLSearchParams(searchParams);
    newParams.set('view', newView);
    return `?${newParams.toString()}`;
  };

  return (
    <>
      <section className="bg-gradient-to-r from-blue-600 to-blue-800 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="text-center">
            <h2 className="text-4xl font-extrabold sm:text-5xl lg:text-6xl">
              Find Your Next Jump
            </h2>
            <p className="mt-6 max-w-2xl mx-auto text-xl text-blue-100">
              Explore skydiving centers worldwide. Filter by price, programs,
              and amenities to plan your perfect adventure.
            </p>
          </div>
        </div>
      </section>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-8">
          <SearchFilters />
        </div>

        <div className="flex justify-end mb-4">
          <div className="inline-flex items-center rounded-md bg-gray-100 p-1">
            <Button
              asChild
              variant={view === 'list' ? 'secondary' : 'ghost'}
              size="sm"
              className="px-4"
            >
              <Link to={getToggleLink('list')} replace>
                <List className="h-4 w-4 mr-2" />
                List
              </Link>
            </Button>
            <Button
              asChild
              variant={view === 'map' ? 'secondary' : 'ghost'}
              size="sm"
              className="px-4"
            >
              <Link to={getToggleLink('map')} replace>
                <MapIcon className="h-4 w-4 mr-2" />
                Map
              </Link>
            </Button>
          </div>
        </div>

        <div
          className={cn(
            'grid grid-cols-1',
            view === 'list' && 'lg:grid-cols-3 gap-8'
          )}
        >
          <div
            className={cn(
              'lg:col-span-2',
              view === 'map' && 'lg:col-span-1 h-[70vh]'
            )}
          >
            <Card className="h-full">
              <Suspense
                fallback={
                  <div className="h-full bg-gray-200 rounded-lg animate-pulse" />
                }
              >
                <Await resolve={data.markers}>
                  {markers => <MapLeafletDynamic markers={markers} />}
                </Await>
              </Suspense>
            </Card>
          </div>

          <div className={cn('lg:col-span-1', view === 'map' && 'hidden')}>
            <Suspense fallback={<DropzoneListSkeleton />}>
              <Await
                resolve={Promise.all([data.dropzones, data.savedDropzoneIds])}
              >
                {([dropzones, savedDropzoneIds]) => (
                  <DropzoneList
                    dropzones={dropzones}
                    savedDropzoneIds={savedDropzoneIds}
                  />
                )}
              </Await>
            </Suspense>
          </div>
        </div>
      </main>
    </>
  );
}
