import { Card } from '@skydrop/ui';
import { Suspense } from 'react';
import { Await } from 'react-router-dom';

import { DropzoneList, DropzoneListSkeleton } from './DropzoneList';
import { MapLeafletDynamic } from './MapLeafletDynamic';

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

interface Marker {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
}

interface LocationPageProps {
  title: string;
  description: string;
  data: {
    dropzones: Promise<Dropzone[]>;
    markers: Promise<Marker[]>;
    savedDropzoneIds: Promise<string[]>;
  };
}

export function LocationPage({ title, description, data }: LocationPageProps) {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="mb-8">
        <h1 className="text-4xl font-bold tracking-tight text-gray-900">
          {title}
        </h1>
        <p className="mt-2 text-lg text-gray-600">{description}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 h-[60vh]">
          <Card className="h-full">
            <Suspense
              fallback={
                <div className="h-full bg-gray-200 rounded-lg animate-pulse" />
              }
            >
              <Await resolve={data.markers}>
                {markers => <MapLeafletDynamic markers={markers} />}
              </Await>
            </Suspense>
          </Card>
        </div>
        <div className="lg:col-span-1">
          <Suspense fallback={<DropzoneListSkeleton />}>
            <Await
              resolve={Promise.all([data.dropzones, data.savedDropzoneIds])}
            >
              {([dropzones, savedDropzoneIds]) => (
                <DropzoneList
                  dropzones={dropzones}
                  savedDropzoneIds={savedDropzoneIds}
                />
              )}
            </Await>
          </Suspense>
        </div>
      </div>
    </div>
  );
}
