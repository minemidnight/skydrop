import {
  Await,
  defer,
  useLoaderData,
  type LoaderFunctionArgs,
} from 'react-router-dom';

import { LocationPage } from '~/components/LocationPage';
import { getSession } from '~/lib/auth';
import { env } from '~/lib/env';

type Params = LoaderFunctionArgs['params'] & {
  country: string;
  region: string;
};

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
  params.set('limit', '1000');
  const response = await fetch(`${apiUrl}/api/dropzones?${params.toString()}`);
  if (!response.ok) {
    return [];
  }
  const data = await response.json();
  return (
    (data.data as Dropzone[] | undefined)?.map(dz => ({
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

export async function loader({ request, params }: LoaderFunctionArgs) {
  const { country, region } = params as Params;
  const searchParams = new URLSearchParams();
  if (country) searchParams.set('country', country);
  if (region) searchParams.set('region', region);

  return defer({
    dropzones: loadDropzones(searchParams),
    markers: loadMarkers(searchParams),
    savedDropzoneIds: loadSavedDropzoneIds(request),
    country,
    region,
  });
}

export default function RegionPage() {
  const data = useLoaderData() as Awaited<ReturnType<typeof loader>>;

  return (
    <Await resolve={Promise.all([data.dropzones, data.markers])}>
      {([dropzones, markers]) => (
        <LocationPage
          title={`Dropzones in ${data.region ?? ''}, ${data.country ?? ''}`}
          description={`Find the best skydiving experiences in ${
            data.region ?? ''
          }.`}
          data={{
            dropzones: Promise.resolve(dropzones),
            markers: Promise.resolve(markers),
            savedDropzoneIds: data.savedDropzoneIds,
          }}
        />
      )}
    </Await>
  );
}
