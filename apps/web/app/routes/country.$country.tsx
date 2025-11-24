import type { LoaderFunctionArgs, MetaFunction } from 'react-router-dom';
import { useLoaderData } from 'react-router-dom';
import { unslugify } from '@skydrop/utils';
import { LocationPage } from '~/components/LocationPage';
import { env } from '~/lib/env';

export const meta: MetaFunction<typeof loader> = ({ data }) => {
  if (!data) {
    return [{ title: 'Country Not Found | SkyDrop' }];
  }

  const { countryName } = data;
  const title = `Skydiving in ${countryName} | SkyDrop`;
  const description = `Find and compare skydiving dropzones across ${countryName}. Compare prices, read reviews, and book your tandem skydive.`;

  return [
    { title },
    { name: 'description', content: description },
    { property: 'og:title', content: title },
    { property: 'og:description', content: description },
  ];
};

export async function loader({ params }: LoaderFunctionArgs) {
  const { country } = params;

  if (!country) {
    throw new Response('Country required', { status: 400 });
  }

  const countryName = unslugify(country);

  const searchParams = new URLSearchParams();
  searchParams.set('country', countryName);

  const response = await fetch(`${env.VITE_API_URL}/api/dropzones?${searchParams}`);
  
  if (!response.ok) {
    throw new Response('Failed to load dropzones', { status: 500 });
  }

  const responseData = await response.json();

  return {
    collection: responseData,
    savedDropzoneIds: [],
    countryName,
    regionName: null,
  };
}

export default function CountryPage() {
  const data = useLoaderData<typeof loader>();

  return (
    <LocationPage
      title={`Skydiving in ${data.countryName}`}
      description={`Explore all skydiving locations across ${data.countryName}.`}
      data={data}
    />
  );
}
