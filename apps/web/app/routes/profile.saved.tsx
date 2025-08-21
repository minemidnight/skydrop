import { Suspense } from 'react';
import {
  Await,
  defer,
  useLoaderData,
  type LoaderFunctionArgs,
} from 'react-router-dom';

import { DropzoneCard } from '~/components/DropzoneCard';
import { DropzoneListSkeleton } from '~/components/DropzoneList';
import { env } from '~/lib/env';

interface Dropzone {
  id: string;
  name: string;
  description: string;
  country: string;
  region: string;
  city: string | null;
  hasAff: boolean;
  isYearRound: boolean;
}

async function loadSavedDropzones(request: Request) {
  const response = await fetch(`${env.VITE_API_URL}/api/saved`, {
    headers: {
      Cookie: request.headers.get('Cookie') ?? '',
    },
  });
  if (!response.ok) throw response;
  return response.json();
}

export async function loader({ request }: LoaderFunctionArgs) {
  return defer({ savedDropzones: loadSavedDropzones(request) });
}

export default function SavedDropzonesPage() {
  const data = useLoaderData() as Awaited<ReturnType<typeof loader>>;

  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">My Saved Dropzones</h2>
      <Suspense fallback={<DropzoneListSkeleton />}>
        <Await resolve={data.savedDropzones}>
          {(dropzones: Dropzone[]) => {
            if (dropzones.length === 0) {
              return (
                <p className="text-gray-500">
                  You haven't saved any dropzones yet.
                </p>
              );
            }
            return (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {dropzones.map(dz => (
                  <DropzoneCard
                    key={dz.id}
                    dropzone={dz}
                    isInitiallySaved={true}
                  />
                ))}
              </div>
            );
          }}
        </Await>
      </Suspense>
    </div>
  );
}
