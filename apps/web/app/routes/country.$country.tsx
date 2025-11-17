import { unslugify } from '@skydrop/utils';
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';

import { LocationPage } from '~/components/LocationPage';
import {
  loadDropzoneCollection,
  loadSavedDropzoneIds,
} from '~/lib/data-loaders';

// Loader function for integration tests (React Router v7 pattern)
export async function loader({ request, params }: { request: Request; params: any; context: any }) {
  const countryName = params.country ? unslugify(params.country) : '';
  const searchParams = new URLSearchParams();
  searchParams.set('country', countryName);

  const [collection, savedDropzoneIds] = await Promise.all([
    loadDropzoneCollection(searchParams),
    loadSavedDropzoneIds(request),
  ]);

  return { collection, savedDropzoneIds, countryName };
}

export function meta({ params }: { params: { country?: string } }) {
  const countryName = params.country ? unslugify(params.country) : 'Country';
  return [
    { title: `Skydiving in ${countryName} | SkyDrop` },
    {
      name: 'description',
      content: `Find and compare skydiving dropzones in ${countryName}.`,
    },
  ];
}

export default function CountryPage() {
  const { country } = useParams<{ country: string }>();
  const [data, setData] = useState<{
    collection: Awaited<ReturnType<typeof loadDropzoneCollection>>;
    savedDropzoneIds: string[];
    countryName: string;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!country) return;

    const fetchData = async () => {
      setLoading(true);
      try {
        const countryName = unslugify(country);
        const searchParams = new URLSearchParams();
        searchParams.set('country', countryName);

        const [collection, savedDropzoneIds] = await Promise.all([
          loadDropzoneCollection(searchParams),
          loadSavedDropzoneIds(new Request(window.location.href)),
        ]);

        setData({ collection, savedDropzoneIds, countryName });
      } catch (error) {
        console.error('Failed to load country data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [country]);

  if (loading || !data) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <p className="text-center text-gray-500">Loading...</p>
      </div>
    );
  }

  return (
    <LocationPage
      title={`Skydiving in ${data.countryName}`}
      description={`Discover the best dropzones across ${data.countryName}.`}
      data={data}
    />
  );
}
