import { unslugify } from '@skydrop/utils';
import {
  useLoaderData,
  type LoaderFunctionArgs,
} from 'react-router-dom';


import { LocationPage } from '~/components/LocationPage';
import {
  loadDropzones,
  loadMarkers,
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

export async function loader({ request, params }: LoaderFunctionArgs) {
  const { country, region } = params;
  if (!country || !region) {
    throw new Response('Not Found', { status: 404 });
  }

  const countryName = unslugify(country);
  const regionName = unslugify(region);

  const searchParams = new URLSearchParams();
  searchParams.set('country', countryName);
  searchParams.set('region', regionName);

  return {
    dropzones: await loadDropzones(searchParams),
    markers: await loadMarkers(searchParams),
    savedDropzoneIds: await loadSavedDropzoneIds(request),
    countryName,
    regionName,
  };
}

export default function RegionPage() {
  const data = useLoaderData() as Awaited<ReturnType<typeof loader>>;

  return (
    <LocationPage
      title={`Skydiving in ${data.regionName}`}
      description={`Discover the best dropzones in the ${data.regionName} region of ${data.countryName}.`}
      data={data}
    />
  );
}
