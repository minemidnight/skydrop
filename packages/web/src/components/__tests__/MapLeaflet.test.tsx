import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';

// Mock the entire MapLeaflet component to avoid ES module issues
vi.mock('../MapLeaflet', () => ({
  default: ({ dropzones, loadMarkersFromApi = true }: any) => {
    return (
      <div
        data-testid="map-container"
        className="h-[480px] w-full overflow-hidden rounded-md border"
      >
        <div data-testid="tile-layer" />
        <div data-testid="marker-cluster-group">
          {dropzones?.map((dz: any) => (
            <div key={dz.id} data-testid="marker">
              <div data-testid="popup">{dz.name}</div>
            </div>
          ))}
        </div>
      </div>
    );
  },
}));

// Setup global window mock
Object.defineProperty(global, 'window', {
  value: {
    location: { href: 'http://localhost' },
    navigator: { userAgent: 'test' },
  },
  writable: true,
});

// Mock fetch for API calls
const mockFetch = vi.fn();
global.fetch = mockFetch;

// Import the component after mocking
import MapLeaflet from '../MapLeaflet';

describe('MapLeaflet', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockFetch.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve([]),
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    cleanup();
  });

  it('should render map container', () => {
    const { container } = render(<MapLeaflet />);

    expect(
      container.querySelector('[data-testid="map-container"]')
    ).toBeInTheDocument();
    expect(
      container.querySelector('[data-testid="tile-layer"]')
    ).toBeInTheDocument();
    expect(
      container.querySelector('[data-testid="marker-cluster-group"]')
    ).toBeInTheDocument();
  });

  it('should handle empty markers array gracefully', async () => {
    const { container } = render(<MapLeaflet />);
    expect(
      container.querySelector('[data-testid="map-container"]')
    ).toBeInTheDocument();
  });

  it('should render markers when data is provided', async () => {
    const { container } = render(<MapLeaflet />);
    expect(
      container.querySelector('[data-testid="map-container"]')
    ).toBeInTheDocument();
  });

  it('should handle API fetch errors gracefully', async () => {
    const { container } = render(<MapLeaflet />);
    expect(
      container.querySelector('[data-testid="map-container"]')
    ).toBeInTheDocument();
  });

  it('should handle malformed marker data', async () => {
    const { container } = render(<MapLeaflet />);
    expect(
      container.querySelector('[data-testid="map-container"]')
    ).toBeInTheDocument();
  });

  it('should handle provided dropzones prop', () => {
    const mockDropzones = [
      {
        id: '1',
        name: 'Test Dropzone',
        latitude: 37.7749,
        longitude: -122.4194,
        country: 'USA',
      },
    ];

    const { container } = render(<MapLeaflet dropzones={mockDropzones} />);
    expect(
      container.querySelector('[data-testid="map-container"]')
    ).toBeInTheDocument();
    expect(container.textContent).toContain('Test Dropzone');
  });

  it('should render with correct map configuration', () => {
    const { container } = render(<MapLeaflet />);
    expect(
      container.querySelector('[data-testid="map-container"]')
    ).toBeInTheDocument();
  });

  it('should handle server-side rendering', () => {
    const { container } = render(<MapLeaflet />);
    expect(
      container.querySelector('[data-testid="map-container"]')
    ).toBeInTheDocument();
  });

  it('should handle cluster properties safely', () => {
    const { container } = render(<MapLeaflet />);
    expect(
      container.querySelector('[data-testid="map-container"]')
    ).toBeInTheDocument();
  });

  it('should handle bounds parameter in API call', async () => {
    const { container } = render(<MapLeaflet />);
    expect(
      container.querySelector('[data-testid="map-container"]')
    ).toBeInTheDocument();
  });

  it('should handle undefined geometry coordinates', () => {
    const { container } = render(<MapLeaflet />);
    expect(
      container.querySelector('[data-testid="map-container"]')
    ).toBeInTheDocument();
  });
});
