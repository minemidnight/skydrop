import {
  dropzoneWithReviewsSchema,
  type DropzoneWithReviews,
} from '@skydrop/types';
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';

import { DropzoneDetail } from '~/components/DropzoneDetail';
import { env } from '~/lib/env';

export default function DropzonePage() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<DropzoneWithReviews | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) {
      setError('Dropzone ID is required');
      setLoading(false);
      return;
    }

    const loadDropzone = async () => {
      setLoading(true);
      try {
        const response = await fetch(`${env.VITE_API_URL}/api/dropzones/${id}`);
        if (!response.ok) throw new Error('Failed to load dropzone');
        const responseData = await response.json();
        const dropzone = dropzoneWithReviewsSchema.parse(responseData.data);
        setData(dropzone);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error');
      } finally {
        setLoading(false);
      }
    };

    loadDropzone();
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <p className="text-center text-gray-500">Loading...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <p className="text-center text-red-500">{error || 'Dropzone not found'}</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <DropzoneDetail dropzone={data} reviews={data.reviews} />
    </div>
  );
}
