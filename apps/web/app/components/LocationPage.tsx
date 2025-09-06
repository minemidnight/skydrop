import { Card } from '@skydrop/ui';

import { DropzoneList } from './DropzoneList';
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
    dropzones: Dropzone[];
    markers: Marker[];
    savedDropzoneIds: string[];
    countryName?: string;
    regionName?: string;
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
            <MapLeafletDynamic markers={data.markers} />
          </Card>
        </div>
        <div className="lg:col-span-1">
          <DropzoneList
            dropzones={data.dropzones}
            savedDropzoneIds={data.savedDropzoneIds}
          />
        </div>
      </div>
    </div>
  );
}
