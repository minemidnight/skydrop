import { Card } from '@skydrop/ui';

import { DropzoneList } from './DropzoneList';
import { MapLeafletDynamic } from './MapLeafletDynamic';

import type { DropzoneCollectionResult } from '~/lib/data-loaders';

interface LocationPageProps {
  title: string;
  description: string;
  data: {
    collection: DropzoneCollectionResult;
    savedDropzoneIds: string[];
    countryName?: string;
    regionName?: string;
  };
}

export function LocationPage({ title, description, data }: LocationPageProps) {
  const { collection, savedDropzoneIds } = data;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="mb-8">
        <h1 className="text-4xl font-bold tracking-tight text-gray-900">
          {title}
        </h1>
        <p className="mt-2 text-lg text-gray-600">{description}</p>
      </div>

      {collection.error && (
        <div
          role="alert"
          className="mb-6 rounded-md border border-red-200 bg-red-50 p-4 text-red-700"
        >
          <p className="font-semibold">We couldn&apos;t load dropzones for this location.</p>
          <p className="text-sm">
            {collection.error.message}
            {collection.error.status ? ` (status: ${collection.error.status})` : ''}
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 h-[60vh]">
          <Card className="h-full">
            <MapLeafletDynamic markers={collection.markers} />
          </Card>
        </div>
        <div className="lg:col-span-1">
          <DropzoneList
            dropzones={collection.dropzones}
            savedDropzoneIds={savedDropzoneIds}
          />
        </div>
      </div>
    </div>
  );
}
