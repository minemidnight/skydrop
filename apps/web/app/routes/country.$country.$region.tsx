import {
  defer,
  useLoaderData,
  useParams,
  type LoaderFunctionArgs,
  type MetaFunction,
} from 'react-router-dom';

import { LocationPage } from '~/components/LocationPage';
import {
  loadDropzones,
  loadMarkers,
  loadSavedDropzoneIds,
} from '~/lib/data-loaders';
import { unslugify } from '~/lib/utils';

export const meta: MetaFunction = ({ params }) => {
  const countryName = params.country ? unslugify(params.country) : '';
  const regionName = params.region ? unslugify(params.region) : '';
  return [
    { title: `Skydiving in ${regionName}, ${countryName} | SkyDrop` },
    {
      name: 'description',
      content: `Find the best skydiving dropzones in ${regionName}, ${countryName}. Compare prices, facilities, and reviews.`,
    },
  ];
};

export async function loader({ request, params }: LoaderFunctionArgs) {
  const country = params.country ? unslugify(params.country) : '';
  const region = params.region ? unslugify(params.region) : '';
  const searchParams = new URLSearchParams({ country, region });

  return defer({
    dropzones: loadDropzones(searchParams),
    markers: loadMarkers(searchParams),
    savedDropzoneIds: loadSavedDropzoneIds(request),
  });
}

export default function RegionPage() {
  const data = useLoaderData() as Awaited<ReturnType<typeof loader>>;
  const { country, region } = useParams();
  const countryName = country ? unslugify(country) : '';
  const regionName = region ? unslugify(region) : '';

  return (
    <LocationPage
      title={`Dropzones in ${regionName}, ${countryName}`}
      description={`Discover and compare skydiving centers across ${regionName}.`}
      data={data}
    />
  );
}