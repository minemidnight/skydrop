import {
  useLoaderData,
  type LoaderFunctionArgs,
} from 'react-router-dom';

import { DropzoneCard } from '~/components/DropzoneCard';
import { env } from '~/lib/env';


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
  return { savedDropzones: await loadSavedDropzones(request) };
}

export default function SavedDropzonesPage() {
  const data = useLoaderData() as Awaited<ReturnType<typeof loader>>;

  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">My Saved Dropzones</h2>
      {data.savedDropzones.length === 0 ? (
        <p className="text-gray-500">
          You haven't saved any dropzones yet.
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.savedDropzones.map((dz: any) => (
            <DropzoneCard
              key={dz.id}
              dropzone={dz}
              isInitiallySaved={true}
            />
          ))}
        </div>
      )}
    </div>
  );
}
