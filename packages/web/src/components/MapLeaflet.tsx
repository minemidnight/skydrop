'use client';

import React, { useEffect, useState, useMemo, useCallback } from 'react';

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
  dropzones?: Array<{
    id: string;
    name: string;
    latitude: number;
    longitude: number;
    country: string;
  }>;
  loadMarkersFromApi?: boolean;
};

export default function MapLeaflet({
  dropzones,
  loadMarkersFromApi = true,
}: MapProps) {
  // Initialize state with guaranteed arrays
  const [markersState, setMarkersState] = useState<{
    data: DropzoneMarker[];
    loading: boolean;
  }>({
    data: [],
    loading: false,
  });

  const [zoom, setZoom] = useState(2);
  const [bounds, setBounds] = useState<[[number, number], [number, number]]>([
    [-90, -180],
    [90, 180],
  ]);

  const center: [number, number] = [20, 0];

  // Cache the dropzones length so the effect doesn't retrigger due to array identity
  const dropzonesLength = Array.isArray(dropzones) ? dropzones.length : 0;

  // Load markers from API or use provided dropzones
  useEffect(() => {
    let isMounted = true;

    if (loadMarkersFromApi) {
      const fetchMarkers = async () => {
        if (!isMounted) return;

        setMarkersState(prev => ({ ...prev, loading: true }));

        try {
          const response = await fetch('/api/dropzones/markers');
          if (!isMounted) return;

          if (response.ok) {
            const data = await response.json();
            // Normalize different possible API shapes
            // - Array of markers
            // - { markers: Marker[] }
            // - { data: Marker[] }
            const normalizedMarkers: DropzoneMarker[] = Array.isArray(data)
              ? data
              : Array.isArray((data as any)?.markers)
                ? (data as any).markers
                : Array.isArray((data as any)?.data)
                  ? (data as any).data
                  : [];

            if (isMounted) {
              setMarkersState({
                data: normalizedMarkers,
                loading: false,
              });
            }
          } else if (isMounted) {
            setMarkersState({
              data: [],
              loading: false,
            });
          }
        } catch (error) {
          console.error('Failed to fetch markers:', error);
          if (isMounted) {
            setMarkersState({
              data: [],
              loading: false,
            });
          }
        }
      };
      fetchMarkers();
    } else if (Array.isArray(dropzones) && dropzones.length > 0) {
      const convertedMarkers = dropzones.map(dz => ({
        ...dz,
        city: null,
        priceTandem: null,
        currency: null,
      }));
      setMarkersState({
        data: convertedMarkers,
        loading: false,
      });
    } else {
      setMarkersState({
        data: [],
        loading: false,
      });
    }

    return () => {
      isMounted = false;
    };
  }, [dropzonesLength, loadMarkersFromApi]);

  // Extract markers from state for easier access
  const markers = markersState.data;
  const loading = markersState.loading;

  // Create supercluster instance with stable reference
  const supercluster = useMemo(() => {
    // Always ensure markers is an array
    const safeMarkers = Array.isArray(markers) ? markers : [];

    if (safeMarkers.length === 0) {
      return null;
    }

    try {
      const SuperCluster = require('supercluster').default;
      const cluster = new SuperCluster({
        radius: 60,
        maxZoom: 14,
        minZoom: 0,
        minPoints: 2,
      });

      const points = safeMarkers
        .filter(
          marker =>
            marker &&
            typeof marker === 'object' &&
            typeof marker.latitude === 'number' &&
            typeof marker.longitude === 'number' &&
            !isNaN(marker.latitude) &&
            !isNaN(marker.longitude)
        )
        .map(marker => ({
          type: 'Feature' as const,
          geometry: {
            type: 'Point' as const,
            coordinates: [marker.longitude, marker.latitude] as [
              number,
              number,
            ],
          },
          properties: marker,
        }));

      if (points.length > 0) {
        cluster.load(points);
      }

      return cluster;
    } catch (error) {
      console.error('Error creating supercluster:', error);
      return null;
    }
  }, [markers]); // Only depend on markers, not the entire state object

  // Get clusters for current zoom and bounds
  const clustersAndPoints = useMemo(() => {
    if (!supercluster) {
      return [];
    }

    try {
      const clusters = supercluster.getClusters(
        [bounds[0][1], bounds[0][0], bounds[1][1], bounds[1][0]], // [west, south, east, north]
        Math.floor(zoom)
      );

      return Array.isArray(clusters) ? clusters : [];
    } catch (error) {
      console.error('Error getting clusters:', error);
      return [];
    }
  }, [supercluster, zoom, bounds]);

  const handleMapMove = useCallback((mapInstance: any) => {
    const newZoom = mapInstance.getZoom();
    const newBounds = mapInstance.getBounds();

    setZoom(newZoom);
    setBounds([
      [newBounds.getSouth(), newBounds.getWest()],
      [newBounds.getNorth(), newBounds.getEast()],
    ]);
  }, []);

  const createMarkerIcon = useCallback((count?: number) => {
    const { divIcon } = require('leaflet');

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
  }, []);

  // Dynamic imports for React Leaflet components
  const { MapContainer, TileLayer, Marker, Popup } = require('react-leaflet');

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
        data-testid="map-container"
        whenCreated={(mapInstance: any) => {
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
          data-testid="tile-layer"
        />

        <div data-testid="marker-cluster-group">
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
                        {[marker.city, marker.country]
                          .filter(Boolean)
                          .join(', ')}
                      </div>
                      {marker.priceTandem && (
                        <div className="text-xs mt-1">
                          Tandem: {marker.priceTandem}{' '}
                          {marker.currency || 'USD'}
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
        </div>
      </MapContainer>
    </div>
  );
}
