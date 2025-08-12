// @ts-nocheck
'use client';

import React, { useEffect, useState, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import SuperCluster from 'supercluster';
import { divIcon } from 'leaflet';
import * as L from 'leaflet';

type DropzoneMarker = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  country: string;
  city: string | null;
  priceTandem: number | null;
  currency: string | null;
};

type MapProps = {
  // For backward compatibility, accept the simplified format
  dropzones?: Array<{
    id: string;
    name: string;
    latitude: number;
    longitude: number;
    country: string;
  }>;
  // But prefer to load markers dynamically
  loadMarkersFromApi?: boolean;
};

// Custom marker icons
const createMarkerIcon = (count?: number) => {
  if (count && count > 1) {
    // Cluster icon
    return divIcon({
      html: `<div class="bg-red-500 text-white rounded-full w-8 h-8 flex items-center justify-center text-sm font-bold shadow-lg">${count}</div>`,
      className: 'custom-cluster-icon',
      iconSize: [32, 32],
      iconAnchor: [16, 16],
    });
  } else {
    // Single dropzone icon
    return divIcon({
      html: `<div class="bg-blue-500 text-white rounded-full w-6 h-6 flex items-center justify-center shadow-md">
        <svg class="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
          <path fill-rule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clip-rule="evenodd" />
        </svg>
      </div>`,
      className: 'custom-marker-icon',
      iconSize: [24, 24],
      iconAnchor: [12, 12],
    });
  }
};

export default function MapLeaflet({
  dropzones,
  loadMarkersFromApi = true,
}: MapProps) {
  const [markers, setMarkers] = useState<DropzoneMarker[]>([]);
  const [zoom, setZoom] = useState(2);
  const [bounds, setBounds] = useState<[[number, number], [number, number]]>([
    [-90, -180],
    [90, 180],
  ]);
  const [loading, setLoading] = useState(false);
  const center: [number, number] = [20, 0];

  // Load markers from API or use provided dropzones
  useEffect(() => {
    if (loadMarkersFromApi) {
      const fetchMarkers = async () => {
        setLoading(true);
        try {
          const response = await fetch('/api/dropzones/markers');
          if (response.ok) {
            const data = await response.json();
            setMarkers(data.markers);
          }
        } catch (error) {
          console.error('Failed to fetch markers:', error);
        } finally {
          setLoading(false);
        }
      };
      fetchMarkers();
    } else if (dropzones) {
      // Convert provided dropzones to marker format
      setMarkers(
        dropzones.map(dz => ({
          ...dz,
          city: null,
          priceTandem: null,
          currency: null,
        }))
      );
    }
  }, [dropzones, loadMarkersFromApi]);

  // Create supercluster instance
  const supercluster = useMemo(() => {
    const cluster = new SuperCluster<DropzoneMarker>({
      radius: 60, // Cluster radius in pixels
      maxZoom: 14, // Maximum zoom level at which clusters are created
      minZoom: 0,
      minPoints: 2, // Minimum number of points to form a cluster
    });

    if (markers.length > 0) {
      // Convert markers to GeoJSON format
      const points = markers.map(marker => ({
        type: 'Feature' as const,
        geometry: {
          type: 'Point' as const,
          coordinates: [marker.longitude, marker.latitude] as [number, number],
        },
        properties: marker,
      }));

      cluster.load(points);
    }

    return cluster;
  }, [markers]);

  // Get clusters for current zoom and bounds
  const clustersAndPoints = useMemo(() => {
    if (!supercluster || markers.length === 0) {
      return [];
    }
    if (!supercluster || markers.length === 0) return [];

    try {
      const clusters = supercluster.getClusters(
        [bounds[0][1], bounds[0][0], bounds[1][1], bounds[1][0]], // [west, south, east, north]
        Math.floor(zoom)
      );

      return clusters;
    } catch (error) {
      console.error('Error getting clusters:', error);
      return [];
    }
  }, [supercluster, zoom, bounds, markers]);

  const handleMapMove = (mapInstance: L.Map) => {
    const zoom = mapInstance.getZoom();
    const bounds = mapInstance.getBounds();

    setZoom(zoom);
    setBounds([
      [bounds.getSouth(), bounds.getWest()],
      [bounds.getNorth(), bounds.getEast()],
    ]);
  };

  if (typeof window === 'undefined') {
    return (
      <div className="h-[480px] w-full overflow-hidden rounded-md border bg-gray-100 flex items-center justify-center">
        Loading map...
      </div>
    );
  }

  return (
    <div className="h-[480px] w-full overflow-hidden rounded-md border">
      {loading && (
        <div className="absolute top-2 left-2 bg-white px-2 py-1 rounded shadow text-sm z-[1000]">
          Loading markers...
        </div>
      )}
      <MapContainer
        center={center}
        zoom={2}
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom={true}
        whenCreated={mapInstance => {
          // Set up event listeners
          mapInstance.on('moveend zoomend', () => handleMapMove(mapInstance));
        }}
      >
        <TileLayer
          url={
            process.env.NEXT_PUBLIC_MAP_TILES_URL ||
            'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
          }
          attribution={
            process.env.NEXT_PUBLIC_MAP_ATTRIBUTION ||
            '&copy; OpenStreetMap contributors'
          }
        />

        {clustersAndPoints.map(cluster => {
          if (!cluster?.geometry?.coordinates || !cluster?.properties) {
            return null;
          }

          const [longitude, latitude] = cluster.geometry.coordinates;
          const isCluster = cluster.properties.cluster;

          if (isCluster) {
            // Render cluster marker
            const pointCount = cluster.properties.point_count;

            return (
              <Marker
                key={`cluster-${cluster.id}`}
                position={[latitude, longitude]}
                icon={createMarkerIcon(pointCount)}
              >
                <Popup>
                  <div className="text-sm">
                    <div className="font-medium">{pointCount} Dropzones</div>
                    <div className="text-xs text-gray-500">
                      Zoom in to see individual dropzones
                    </div>
                  </div>
                </Popup>
              </Marker>
            );
          } else {
            // Render individual marker
            const marker = cluster.properties as DropzoneMarker;

            return (
              <Marker
                key={`marker-${marker.id}`}
                position={[latitude, longitude]}
                icon={createMarkerIcon()}
              >
                <Popup>
                  <div className="text-sm">
                    <div className="font-medium">{marker.name}</div>
                    <div className="text-xs text-gray-500">
                      {[marker.city, marker.country].filter(Boolean).join(', ')}
                    </div>
                    {marker.priceTandem && (
                      <div className="text-xs mt-1">
                        Tandem: {marker.priceTandem} {marker.currency || 'USD'}
                      </div>
                    )}
                    <div className="mt-2">
                      <a
                        href={`/dropzone/${marker.id}`}
                        className="text-blue-600 hover:text-blue-700 underline text-xs"
                        onClick={e => e.stopPropagation()}
                      >
                        View Details
                      </a>
                    </div>
                  </div>
                </Popup>
              </Marker>
            );
          }
        })}
      </MapContainer>
    </div>
  );
}
