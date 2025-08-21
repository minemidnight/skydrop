import { lazy, Suspense } from 'react';

const MapLeaflet = lazy(() => import('./MapLeaflet'));

const LoadingComponent = () => (
  <div className="h-96 bg-gray-200 rounded-lg flex items-center justify-center animate-pulse">
    <div className="text-gray-500">Loading map...</div>
  </div>
);

interface MarkerData {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
}

interface MapLeafletDynamicProps {
  markers: MarkerData[];
}

export function MapLeafletDynamic({ markers }: MapLeafletDynamicProps) {
  // The check for `window` ensures this component only renders on the client.
  if (typeof window === 'undefined') {
    return <LoadingComponent />;
  }

  return (
    <Suspense fallback={<LoadingComponent />}>
      <MapLeaflet markers={markers} />
    </Suspense>
  );
}
