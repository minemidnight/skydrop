import {
  defer,
  useLoaderData,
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
  const countryName = params.country ? unslugify(params.country) : 'a country';
  return [
    { title: `Skydiving in ${countryName} | SkyDrop` },
    {
      name: 'description',
      content: `Find the best skydiving dropzones in ${countryName}. Compare prices, facilities, and reviews.`,
    },
  ];
};

export async function loader({ request, params }: LoaderFunctionArgs) {
  const country = params.country ? unslugify(params.country) : '';
  const searchParams = new URLSearchParams({ country });

  return defer({
    dropzones: loadDropzones(searchParams),
    markers: loadMarkers(searchParams),
    savedDropzoneIds: loadSavedDropzoneIds(request),
  });
}

export default function CountryPage() {
  const data = useLoaderData() as Awaited<ReturnType<typeof loader>>;
  const { country } = useParams();
  const countryName = country ? unslugify(country) : '';

  return (
    <LocationPage
      title={`Dropzones in ${countryName}`}
      description={`Discover and compare skydiving centers across ${countryName}.`}
      data={data}
    />
  );
}