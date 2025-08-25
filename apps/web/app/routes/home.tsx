import { Button, Card, cn } from '@skydrop/ui';
import { List, Map as MapIcon } from 'lucide-react';
import { Suspense, useState } from 'react';
import {
  Await,
  defer,
  useLoaderData,
  type LoaderFunctionArgs,
} from 'react-router-dom';

import { DropzoneList, DropzoneListSkeleton } from '~/components/DropzoneList';
import { MapLeafletDynamic } from '~/components/MapLeafletDynamic';
import { SearchFilters } from '~/components/SearchFilters';
import { getSession } from '~/lib/auth';
import { env } from '~/lib/env';

export function meta() {
  return [
    { title: 'SkyDrop - Discover Amazing Dropzones' },
    {
      name: 'description',
      content: 'Find and book skydiving experiences at dropzones worldwide',
    },
  ];
}

interface Dropzone {
  id: string;
  name: string;
  description: string;
  country: string;
  region: string;
  city: string | null;
  hasAff: boolean;
  isYearRound: boolean;
  latitude: number;
  longitude: number;
}

async function loadDropzones(params: URLSearchParams) {
  const apiUrl = env.VITE_API_URL;
  const response = await fetch(`${apiUrl}/api/dropzones?${params.toString()}`);
  if (!response.ok) {
    throw new Response('Failed to fetch dropzones', {
      status: response.status,
    });
  }
  const data = await response.json();
  return (data.data as Dropzone[]) ?? [];
}

async function loadMarkers(params: URLSearchParams) {
  const apiUrl = env.VITE_API_URL;
  params.set('limit', '1000'); // Ensure we get all markers for the map
  const response = await fetch(`${apiUrl}/api/dropzones?${params.toString()}`);
  if (!response.ok) {
    return [];
  }
  const data = await response.json();
  return (
    (data.data as Dropzone[] | undefined)
      ?.filter(dz => dz && dz.id)
      .map(dz => ({
        id: dz.id,
        name: dz.name,
        latitude: dz.latitude,
        longitude: dz.longitude,
      })) ?? []
  );
}

async function loadSavedDropzoneIds(request: Request) {
  const { user } = await getSession(request);
  if (!user) return [];

  const apiUrl = env.VITE_API_URL;
  const response = await fetch(`${apiUrl}/api/saved`, {
    headers: { Cookie: request.headers.get('Cookie') ?? '' },
  });
  if (!response.ok) return [];
  const savedDropzones = (await response.json()) as { id: string }[];
  return savedDropzones.map(dz => dz.id);
}

export async function loader({ request }: LoaderFunctionArgs) {
  const url = new URL(request.url);
  const searchParams = url.searchParams;

  const dropzonesPromise = loadDropzones(searchParams);
  const markersPromise = loadMarkers(searchParams);
  const savedIdsPromise = loadSavedDropzoneIds(request);

  return defer({
    dropzones: dropzonesPromise,
    markers: markersPromise,
    savedDropzoneIds: savedIdsPromise,
  });
}

export default function Home() {
  const data = useLoaderData() as Awaited<ReturnType<typeof loader>>;
  const [view, setView] = useState<'list' | 'map'>('list');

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
              variant={view === 'list' ? 'secondary' : 'ghost'}
              size="sm"
              onClick={() => setView('list')}
              className="px-4"
            >
              <List className="h-4 w-4 mr-2" />
              List
            </Button>
            <Button
              variant={view === 'map' ? 'secondary' : 'ghost'}
              size="sm"
              onClick={() => setView('map')}
              className="px-4"
            >
              <MapIcon className="h-4 w-4 mr-2" />
              Map
            </Button>
          </div>
        </div>

        <div
          className={cn(
            'grid grid-cols-1 lg:grid-cols-3 gap-8',
            view === 'map' && 'lg:grid-cols-1'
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
