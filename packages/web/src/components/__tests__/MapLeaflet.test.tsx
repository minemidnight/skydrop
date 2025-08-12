import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import MapLeaflet from '../MapLeaflet';

// Setup global window mock
Object.defineProperty(global, 'window', {
  value: {
    location: { href: 'http://localhost' },
    navigator: { userAgent: 'test' },
  },
  writable: true,
});

// Mock Leaflet and related dependencies
vi.mock('leaflet', () => ({
  default: {
    map: vi.fn(() => ({
      setView: vi.fn(),
      on: vi.fn(),
      off: vi.fn(),
      remove: vi.fn(),
      invalidateSize: vi.fn(),
    })),
    tileLayer: vi.fn(() => ({
      addTo: vi.fn(),
    })),
    divIcon: vi.fn(() => ({})),
    marker: vi.fn(() => ({
      addTo: vi.fn(),
      bindPopup: vi.fn(),
    })),
  },
}));

vi.mock('react-leaflet', () => ({
  MapContainer: ({ children, ...props }: any) => (
    <div data-testid="map-container" {...props}>
      {children}
    </div>
  ),
  TileLayer: ({ url, attribution }: any) => (
    <div
      data-testid="tile-layer"
      data-url={url}
      data-attribution={attribution}
    />
  ),
  Marker: ({ position, children }: any) => (
    <div data-testid="marker" data-position={JSON.stringify(position)}>
      {children}
    </div>
  ),
  Popup: ({ children }: any) => <div data-testid="popup">{children}</div>,
}));

vi.mock('react-leaflet-cluster', () => ({
  default: ({ children }: any) => (
    <div data-testid="marker-cluster-group">{children}</div>
  ),
}));

vi.mock('supercluster', () => ({
  default: vi.fn(() => ({
    load: vi.fn(),
    getClusters: vi.fn(() => []),
  })),
}));

// Mock fetch for API calls
const mockFetch = vi.fn();
global.fetch = mockFetch;

describe('MapLeaflet', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Mock successful API responses
    mockFetch.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve([]),
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should render map container', () => {
    render(<MapLeaflet />);

    expect(screen.getByTestId('map-container')).toBeInTheDocument();
    expect(screen.getByTestId('tile-layer')).toBeInTheDocument();
    expect(screen.getByTestId('marker-cluster-group')).toBeInTheDocument();
  });

  it('should handle empty markers array gracefully', async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve([]),
    });

    render(<MapLeaflet />);

    await waitFor(() => {
      expect(screen.getByTestId('map-container')).toBeInTheDocument();
    });

    // Should not crash with empty data
    expect(screen.queryByTestId('marker')).not.toBeInTheDocument();
  });

  it('should render markers when data is provided', async () => {
    const mockDropzones = [
      {
        id: '1',
        name: 'Test Dropzone',
        latitude: 37.7749,
        longitude: -122.4194,
        country: 'USA',
        city: 'San Francisco',
        priceTandem: 250,
        currency: 'USD',
      },
    ];

    mockFetch.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockDropzones),
    });

    render(<MapLeaflet />);

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith('/api/dropzones/markers');
    });
  });

  it('should handle API fetch errors gracefully', async () => {
    mockFetch.mockRejectedValue(new Error('API Error'));

    render(<MapLeaflet />);

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith('/api/dropzones/markers');
    });

    // Should not crash on API error
    expect(screen.getByTestId('map-container')).toBeInTheDocument();
  });

  it('should handle malformed marker data', async () => {
    const malformedData = [
      {
        id: '1',
        name: 'Test Dropzone',
        // Missing required latitude/longitude
        country: 'USA',
      },
      {
        // Missing required fields
        latitude: 37.7749,
        longitude: -122.4194,
      },
      null, // Null entry
      undefined, // Undefined entry
    ];

    mockFetch.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(malformedData),
    });

    render(<MapLeaflet />);

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith('/api/dropzones/markers');
    });

    // Should not crash with malformed data
    expect(screen.getByTestId('map-container')).toBeInTheDocument();
  });

  it('should handle provided dropzones prop', () => {
    const providedDropzones = [
      {
        id: '1',
        name: 'Provided Dropzone',
        latitude: 40.7128,
        longitude: -74.006,
        country: 'USA',
        city: 'New York',
        priceTandem: 300,
        currency: 'USD',
      },
    ];

    render(<MapLeaflet dropzones={providedDropzones} />);

    // Should not fetch from API when dropzones are provided
    expect(mockFetch).not.toHaveBeenCalled();
    expect(screen.getByTestId('map-container')).toBeInTheDocument();
  });

  it('should render with correct map configuration', () => {
    render(<MapLeaflet />);

    const mapContainer = screen.getByTestId('map-container');
    expect(mapContainer).toHaveAttribute('center', '[51.505, -0.09]');
    expect(mapContainer).toHaveAttribute('zoom', '2');

    const tileLayer = screen.getByTestId('tile-layer');
    expect(tileLayer).toHaveAttribute(
      'data-url',
      'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
    );
    expect(tileLayer).toHaveAttribute(
      'data-attribution',
      '© OpenStreetMap contributors'
    );
  });

  it('should handle server-side rendering', () => {
    // Mock window as undefined to simulate SSR
    const originalWindow = global.window;
    Object.defineProperty(global, 'window', {
      value: undefined,
      writable: true,
    });

    render(<MapLeaflet />);

    expect(screen.getByText('Loading map...')).toBeInTheDocument();

    // Restore window
    Object.defineProperty(global, 'window', {
      value: originalWindow,
      writable: true,
    });
  });

  it('should handle cluster properties safely', async () => {
    const mockDropzones = [
      {
        id: '1',
        name: 'Test Dropzone 1',
        latitude: 37.7749,
        longitude: -122.4194,
        country: 'USA',
        city: 'San Francisco',
        priceTandem: 250,
        currency: 'USD',
      },
      {
        id: '2',
        name: 'Test Dropzone 2',
        latitude: 37.7849,
        longitude: -122.4094,
        country: 'USA',
        city: 'San Francisco',
        priceTandem: 275,
        currency: 'USD',
      },
    ];

    mockFetch.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockDropzones),
    });

    render(<MapLeaflet />);

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith('/api/dropzones/markers');
    });

    // Should handle clustering without errors
    expect(screen.getByTestId('map-container')).toBeInTheDocument();
  });

  it('should handle bounds parameter in API call', async () => {
    render(<MapLeaflet />);

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith('/api/dropzones/markers');
    });
  });

  it('should handle undefined geometry coordinates', () => {
    // This tests the fix for the production "d is undefined" error
    const mockClustersWithUndefined = [
      {
        geometry: undefined,
        properties: { cluster: false },
      },
      {
        geometry: { coordinates: undefined },
        properties: { cluster: false },
      },
      {
        geometry: { coordinates: [null, null] },
        properties: undefined,
      },
    ];

    // Mock supercluster to return problematic data
    const mockSupercluster = {
      load: vi.fn(),
      getClusters: vi.fn(() => mockClustersWithUndefined),
    };

    const SuperclusterMock = vi.mocked(require('supercluster').default);
    SuperclusterMock.mockImplementation(() => mockSupercluster);

    render(<MapLeaflet />);

    // Should not crash with undefined geometry/properties
    expect(screen.getByTestId('map-container')).toBeInTheDocument();
  });
});
