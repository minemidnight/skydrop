import type { LoaderFunctionArgs, MetaFunction } from 'react-router-dom';
import { useLoaderData } from 'react-router-dom';
import { unslugify } from '@skydrop/utils';
import { LocationPage } from '~/components/LocationPage';
import { env } from '~/lib/env';

export const meta: MetaFunction<typeof loader> = ({ data }) => {
  if (!data) {
    return [{ title: 'Region Not Found | SkyDrop' }];
  }

  const { countryName, regionName } = data;
  const title = `Skydiving in ${regionName}, ${countryName} | SkyDrop`;
  const description = `Find and compare the best skydiving dropzones in ${regionName}, ${countryName}. Compare prices, read reviews, and book your jump.`;

  return [
    { title },
    { name: 'description', content: description },
    { property: 'og:title', content: title },
    { property: 'og:description', content: description },
  ];
};

export async function loader({ params }: LoaderFunctionArgs) {
  const { country, region } = params;

  if (!country || !region) {
    throw new Response('Country and region required', { status: 400 });
  }

  const countryName = unslugify(country);
  const regionName = unslugify(region);

  const searchParams = new URLSearchParams();
  searchParams.set('country', countryName);
  searchParams.set('region', regionName);

  const response = await fetch(`${env.VITE_API_URL}/api/dropzones?${searchParams}`);
  
  if (!response.ok) {
    throw new Response('Failed to load dropzones', { status: 500 });
  }

  const responseData = await response.json();

  return {
    collection: responseData,
    savedDropzoneIds: [], // TODO: Load from session
    countryName,
    regionName,
  };
}

export default function RegionPage() {
  const data = useLoaderData<typeof loader>();

  return (
    <LocationPage
      title={`Skydiving in ${data.regionName}`}
      description={`Discover the best dropzones in the ${data.regionName} region of ${data.countryName}.`}
      data={data}
    />
  );
}
