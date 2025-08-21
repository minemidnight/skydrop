import { Suspense } from 'react';
import {
  Await,
  defer,
  useLoaderData,
  type LoaderFunctionArgs,
} from 'react-router-dom';

import { DropzoneDetail } from '~/components/DropzoneDetail';
import { DropzoneDetailSkeleton } from '~/components/DropzoneDetailSkeleton';
import { env } from '~/lib/env';

type Params = LoaderFunctionArgs['params'] & {
  id: string;
};

interface Dropzone {
  id: string;
  name: string;
  description: string;
  country: string;
  region: string;
  city: string;
  latitude: number;
  longitude: number;
  website?: string;
  phone?: string;
  email?: string;
  priceTandem?: number;
  priceAff?: number;
  hasAff?: boolean;
  isYearRound?: boolean;
}

interface Review {
  id: string;
  rating: number;
  title: string | null;
  content: string | null;
  createdAt: string;
  user: { name: string | null } | null;
  isAnonymous: boolean;
}

interface DropzoneData {
  dropzone: Dropzone;
  reviews: Review[];
}

async function loadDropzone(id: string): Promise<DropzoneData> {
  const apiUrl = env.VITE_API_URL;
  const response = await fetch(`${apiUrl}/api/dropzones/${id}`);
  if (!response.ok) {
    throw new Response('Dropzone not found', { status: 404 });
  }
  const data = await response.json();
  return data.data;
}

export async function loader({ params }: LoaderFunctionArgs) {
  const { id } = params as Params;
  if (!id) {
    throw new Response('Not Found', { status: 404 });
  }
  return defer({ dropzoneData: loadDropzone(id) });
}

export default function DropzonePage() {
  const data = useLoaderData() as Awaited<ReturnType<typeof loader>>;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <Suspense fallback={<DropzoneDetailSkeleton />}>
        <Await resolve={data.dropzoneData}>
          {({ dropzone, reviews }) => (
            <DropzoneDetail dropzone={dropzone} reviews={reviews} />
          )}
        </Await>
      </Suspense>
    </div>
  );
}
