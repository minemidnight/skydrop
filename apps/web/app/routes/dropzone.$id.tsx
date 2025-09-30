import {
  dropzoneWithReviewsSchema,
  type DropzoneWithReviews,
} from '@skydrop/types';
import {
  useLoaderData,
  type LoaderFunctionArgs,
} from 'react-router-dom';


import { DropzoneDetail } from '~/components/DropzoneDetail';
import { env } from '~/lib/env';


export async function loader({ params }: LoaderFunctionArgs) {
  const { id } = params;
  if (!id) throw new Response('Not Found', { status: 404 });

  const loadDropzone = async () => {
    const response = await fetch(`${env.VITE_API_URL}/api/dropzones/${id}`);
    if (!response.ok) throw response;
    const data = await response.json();
    return dropzoneWithReviewsSchema.parse(data.data);
  };

  return await loadDropzone();
}

export default function DropzonePage() {
  const data = useLoaderData<DropzoneWithReviews>();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <DropzoneDetail dropzone={data} reviews={data.reviews} />
    </div>
  );
}
