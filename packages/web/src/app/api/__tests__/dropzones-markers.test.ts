import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import { GET } from '../dropzones/markers/route';
import { optimizedQueries } from '@/lib/db-optimization';

// Mock dependencies
vi.mock('@/lib/db-optimization', () => ({
  optimizedQueries: {
    getDropzoneMarkers: vi.fn(),
  },
}));

vi.mock('@/lib/performance', () => ({
  withPerformanceMonitoring: vi.fn((name, fn) => fn()),
}));

const mockOptimizedQueries = vi.mocked(optimizedQueries);

describe('/api/dropzones/markers', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    vi.resetModules();

    // Reset performance monitoring mock
    const { withPerformanceMonitoring } = await import('@/lib/performance');
    vi.mocked(withPerformanceMonitoring).mockImplementation((name, fn) => fn());
  });

  describe('GET', () => {
    it('should return markers without bounds', async () => {
      const mockMarkers = [
        {
          id: '1',
          name: 'Test Dropzone 1',
          latitude: 37.7749,
          longitude: -122.4194,
          country: 'USA',
          city: 'San Francisco',
          priceTandem: 250,
          currency: 'USD',
          hasAff: false,
          indoorTunnel: false,
        },
        {
          id: '2',
          name: 'Test Dropzone 2',
          latitude: 40.7128,
          longitude: -74.006,
          country: 'USA',
          city: 'New York',
          priceTandem: 300,
          currency: 'USD',
          hasAff: false,
          indoorTunnel: false,
        },
      ];

      mockOptimizedQueries.getDropzoneMarkers.mockResolvedValue(mockMarkers);

      const request = new NextRequest('http://localhost/api/dropzones/markers');
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toEqual(mockMarkers);
      expect(mockOptimizedQueries.getDropzoneMarkers).toHaveBeenCalledWith(
        undefined
      );

      // Check caching headers
      expect(response.headers.get('Cache-Control')).toBe(
        'public, s-maxage=600, stale-while-revalidate=1800'
      );
      expect(response.headers.get('X-Performance')).toBe('optimized');
      expect(response.headers.get('X-Cache-Key')).toBe('markers:all');
    });

    it('should return markers with bounds', async () => {
      const mockMarkers = [
        {
          id: '1',
          name: 'Bounded Dropzone',
          latitude: 37.7749,
          longitude: -122.4194,
          country: 'USA',
          city: 'San Francisco',
          priceTandem: 250,
          currency: 'USD',
          hasAff: false,
          indoorTunnel: false,
        },
      ];

      const bounds = {
        north: 38.0,
        south: 37.5,
        east: -122.0,
        west: -122.5,
      };

      mockOptimizedQueries.getDropzoneMarkers.mockResolvedValue(mockMarkers);

      const url = new URL('http://localhost/api/dropzones/markers');
      url.searchParams.set('north', bounds.north.toString());
      url.searchParams.set('south', bounds.south.toString());
      url.searchParams.set('east', bounds.east.toString());
      url.searchParams.set('west', bounds.west.toString());

      const request = new NextRequest(url.toString());
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toEqual(mockMarkers);
      expect(mockOptimizedQueries.getDropzoneMarkers).toHaveBeenCalledWith(
        bounds
      );
      expect(response.headers.get('X-Cache-Key')).toBe('markers:bounded');
    });

    it('should handle partial bounds parameters', async () => {
      const mockMarkers: any[] = [];
      mockOptimizedQueries.getDropzoneMarkers.mockResolvedValue(mockMarkers);

      const url = new URL('http://localhost/api/dropzones/markers');
      url.searchParams.set('north', '38.0');
      url.searchParams.set('south', '37.5');
      // Missing east and west

      const request = new NextRequest(url.toString());
      const response = await GET(request);

      expect(response.status).toBe(200);
      expect(mockOptimizedQueries.getDropzoneMarkers).toHaveBeenCalledWith(
        undefined
      );
    });

    it('should handle invalid bounds parameters', async () => {
      const mockMarkers: any[] = [];
      mockOptimizedQueries.getDropzoneMarkers.mockResolvedValue(mockMarkers);

      const url = new URL('http://localhost/api/dropzones/markers');
      url.searchParams.set('north', 'invalid');
      url.searchParams.set('south', 'invalid');
      url.searchParams.set('east', 'invalid');
      url.searchParams.set('west', 'invalid');

      const request = new NextRequest(url.toString());
      const response = await GET(request);

      expect(response.status).toBe(200);
      expect(mockOptimizedQueries.getDropzoneMarkers).toHaveBeenCalledWith(
        undefined
      );
    });

    it('should return empty array when no markers found', async () => {
      mockOptimizedQueries.getDropzoneMarkers.mockResolvedValue([]);

      const request = new NextRequest('http://localhost/api/dropzones/markers');
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toEqual([]);
    });

    it('should handle database errors', async () => {
      mockOptimizedQueries.getDropzoneMarkers.mockRejectedValue(
        new Error('Database connection failed')
      );

      const request = new NextRequest('http://localhost/api/dropzones/markers');
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data).toEqual({ error: 'Failed to fetch dropzone markers' });
    });

    it('should handle malformed marker data gracefully', async () => {
      const malformedMarkers = [
        {
          id: '1',
          name: 'Valid Dropzone',
          latitude: 37.7749,
          longitude: -122.4194,
          country: 'USA',
          city: 'San Francisco',
          priceTandem: 250,
          currency: 'USD',
          hasAff: false,
          indoorTunnel: false,
        },
        {
          // Missing required fields
          id: '2',
          name: 'Invalid Dropzone',
          hasAff: false,
          indoorTunnel: false,
        },
        {
          // Null entry becomes empty object with defaults
          hasAff: false,
          indoorTunnel: false,
        },
        {
          id: '3',
          name: 'Another Valid Dropzone',
          latitude: 40.7128,
          longitude: -74.006,
          country: 'USA',
          city: 'New York',
          priceTandem: 300,
          currency: 'USD',
          hasAff: false,
          indoorTunnel: false,
        },
      ];

      mockOptimizedQueries.getDropzoneMarkers.mockResolvedValue(
        malformedMarkers
      );

      const request = new NextRequest('http://localhost/api/dropzones/markers');
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toEqual(malformedMarkers); // API should return data as-is, let client handle validation
    });

    it('should handle extreme coordinate values', async () => {
      const bounds = {
        north: 90,
        south: -90,
        east: 180,
        west: -180,
      };

      mockOptimizedQueries.getDropzoneMarkers.mockResolvedValue([]);

      const url = new URL('http://localhost/api/dropzones/markers');
      url.searchParams.set('north', bounds.north.toString());
      url.searchParams.set('south', bounds.south.toString());
      url.searchParams.set('east', bounds.east.toString());
      url.searchParams.set('west', bounds.west.toString());

      const request = new NextRequest(url.toString());
      const response = await GET(request);

      expect(response.status).toBe(200);
      expect(mockOptimizedQueries.getDropzoneMarkers).toHaveBeenCalledWith(
        bounds
      );
    });

    it('should handle zero coordinate values', async () => {
      const bounds = {
        north: 0,
        south: 0,
        east: 0,
        west: 0,
      };

      mockOptimizedQueries.getDropzoneMarkers.mockResolvedValue([]);

      const url = new URL('http://localhost/api/dropzones/markers');
      url.searchParams.set('north', '0');
      url.searchParams.set('south', '0');
      url.searchParams.set('east', '0');
      url.searchParams.set('west', '0');

      const request = new NextRequest(url.toString());
      const response = await GET(request);

      expect(response.status).toBe(200);
      // Zero values are falsy, so bounds should be undefined
      expect(mockOptimizedQueries.getDropzoneMarkers).toHaveBeenCalledWith(
        undefined
      );
    });

    it('should handle performance monitoring errors', async () => {
      const mockMarkers: any[] = [];
      mockOptimizedQueries.getDropzoneMarkers.mockResolvedValue(mockMarkers);

      // Mock performance monitoring to throw
      const { withPerformanceMonitoring } = await import('@/lib/performance');
      vi.mocked(withPerformanceMonitoring).mockImplementation(() => {
        throw new Error('Performance monitoring failed');
      });

      const request = new NextRequest('http://localhost/api/dropzones/markers');
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(500);
      expect(data).toEqual({ error: 'Failed to fetch dropzone markers' });
    });

    it('should handle large datasets efficiently', async () => {
      // Generate large dataset
      const largeMarkerSet = Array.from({ length: 10000 }, (_, i) => ({
        id: i.toString(),
        name: `Dropzone ${i}`,
        latitude: Math.random() * 180 - 90,
        longitude: Math.random() * 360 - 180,
        country: 'Test Country',
        city: 'Test City',
        priceTandem: Math.floor(Math.random() * 500) + 100,
        currency: 'USD',
      }));

      mockOptimizedQueries.getDropzoneMarkers.mockResolvedValue(largeMarkerSet);

      const request = new NextRequest('http://localhost/api/dropzones/markers');
      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toHaveLength(10000);
      expect(response.headers.get('Cache-Control')).toBe(
        'public, s-maxage=600, stale-while-revalidate=1800'
      );
    });
  });
});
