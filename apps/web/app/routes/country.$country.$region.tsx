import { unslugify } from '@skydrop/utils';
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';

import { LocationPage } from '~/components/LocationPage';
import {
  loadDropzoneCollection,
  loadSavedDropzoneIds,
} from '~/lib/data-loaders';

export function meta({
  params,
}: {
  params: { country?: string; region?: string };
}) {
  const countryName = params.country ? unslugify(params.country) : 'Country';
  const regionName = params.region ? unslugify(params.region) : 'Region';
  return [
    { title: `Skydiving in ${regionName}, ${countryName} | SkyDrop` },
    {
      name: 'description',
      content: `Find and compare skydiving dropzones in ${regionName}, ${countryName}.`,
    },
  ];
}

export default function RegionPage() {
  const { country, region } = useParams<{ country: string; region: string }>();
  const [data, setData] = useState<{
    collection: Awaited<ReturnType<typeof loadDropzoneCollection>>;
    savedDropzoneIds: string[];
    countryName: string;
    regionName: string;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!country || !region) return;

    const fetchData = async () => {
      setLoading(true);
      try {
        const countryName = unslugify(country);
        const regionName = unslugify(region);

        const searchParams = new URLSearchParams();
        searchParams.set('country', countryName);
        searchParams.set('region', regionName);

        const [collection, savedDropzoneIds] = await Promise.all([
          loadDropzoneCollection(searchParams),
          loadSavedDropzoneIds(new Request(window.location.href)),
        ]);

        setData({ collection, savedDropzoneIds, countryName, regionName });
      } catch (error) {
        console.error('Failed to load region data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [country, region]);

  if (loading || !data) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <p className="text-center text-gray-500">Loading...</p>
      </div>
    );
  }

  return (
    <LocationPage
      title={`Skydiving in ${data.regionName}`}
      description={`Discover the best dropzones in the ${data.regionName} region of ${data.countryName}.`}
      data={data}
    />
  );
}
