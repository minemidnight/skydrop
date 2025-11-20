import { Button, Card, cn } from '@skydrop/ui';
import { List, Map as MapIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';

import { DropzoneList } from '~/components/DropzoneList';
import { MapLeafletDynamic } from '~/components/MapLeafletDynamic';
import { SearchFilters } from '~/components/SearchFilters';
import { loadDropzoneCollection, loadSavedDropzoneIds } from '~/lib/data-loaders';

// Loader function for integration tests (React Router v7 pattern)
export async function loader({ request }: { request: Request; params: any; context: any }) {
  const url = new URL(request.url);
  const searchParams = new URLSearchParams(url.search);
  const [collection, savedDropzoneIds] = await Promise.all([
    loadDropzoneCollection(searchParams),
    loadSavedDropzoneIds(request),
  ]);
  return { collection, savedDropzoneIds };
}

export function meta() {
  return [
    { title: 'SkyDrop - Discover Amazing Dropzones' },
    {
      name: 'description',
      content: 'Find and book skydiving experiences at dropzones worldwide',
    },
  ];
}

export default function Home() {
  const [searchParams] = useSearchParams();
  const view = searchParams.get('view') === 'map' ? 'map' : 'list';

  const [collection, setCollection] = useState<Awaited<ReturnType<typeof loadDropzoneCollection>>>({
    dropzones: [],
    markers: [],
    error: null,
  });
  const [savedDropzoneIds, setSavedDropzoneIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [collectionData, savedIds] = await Promise.all([
          loadDropzoneCollection(searchParams),
          loadSavedDropzoneIds(new Request(window.location.href)),
        ]);
        setCollection(collectionData);
        setSavedDropzoneIds(savedIds);
      } catch (error) {
        console.error('Failed to load data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [searchParams]);

  // Helper to preserve existing search params when changing view
  const getToggleLink = (newView: 'list' | 'map') => {
    const newParams = new URLSearchParams(searchParams);
    newParams.set('view', newView);
    return `?${newParams.toString()}`;
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <p className="text-center text-gray-500">Loading...</p>
      </div>
    );
  }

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
        {collection.error && (
          <div
            role="alert"
            className="mb-6 rounded-md border border-red-200 bg-red-50 p-4 text-red-700"
          >
            <p className="font-semibold">We couldn&apos;t load dropzones right now.</p>
            <p className="text-sm">
              {collection.error.message}
              {collection.error.status ? ` (status: ${collection.error.status})` : ''}
            </p>
          </div>
        )}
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
              view === 'map' && 'lg:col-span-3 h-[70vh]'
            )}
          >
            <Card className="h-full">
              <MapLeafletDynamic markers={collection.markers} />
            </Card>
          </div>

          <div className={cn('lg:col-span-1', view === 'map' && 'hidden')}>
            <DropzoneList
              dropzones={collection.dropzones}
              savedDropzoneIds={savedDropzoneIds}
            />
          </div>
        </div>
      </main>
    </>
  );
}
