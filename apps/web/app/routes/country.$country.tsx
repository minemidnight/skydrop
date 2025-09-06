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

export async function loader({ request, params }: LoaderFunctionArgs) {
  const { country } = params;
  if (!country) {
    throw new Response('Not Found', { status: 404 });
  }

  const countryName = unslugify(country);
  const searchParams = new URLSearchParams();
  searchParams.set('country', countryName);

  return {
    dropzones: await loadDropzones(searchParams),
    markers: await loadMarkers(searchParams),
    savedDropzoneIds: await loadSavedDropzoneIds(request),
    countryName,
  };
}

export default function CountryPage() {
  const data = useLoaderData() as Awaited<ReturnType<typeof loader>>;

  return (
    <LocationPage
      title={`Skydiving in ${data.countryName}`}
      description={`Discover the best dropzones across ${data.countryName}.`}
      data={data}
    />
  );
}
