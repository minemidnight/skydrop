/**
 * Integration Tests for API Response Handling
 *
 * Tests how the application handles various API responses, error conditions,
 * and edge cases when communicating with the dropzone search API
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

import {
  mockFetch,
  resetMocks,
  createMockDropzone,
} from '@/test-utils';
import { loader as countryLoader } from '~/routes/country.$country';
import { loader as homeLoader } from '~/routes/home';

// Mock react-router-dom's defer function
vi.mock('react-router-dom', async importOriginal => {
  const actual = await importOriginal<typeof import('react-router-dom')>();
  return {
    ...actual,
    defer: (data: Record<string, unknown>) => ({
      data,
      json: () => Promise.resolve(data),
      text: () => Promise.resolve(JSON.stringify(data)),
    }),
  };
});

// Mock environment variables
const mockApiUrl = 'https://api.local.skydrop.zone:47281';

interface HomeLoaderData {
  dropzones: any[];
  markers: any[];
  savedDropzoneIds: string[];
}

describe('API Response Handling', () => {
  beforeEach(() => {
    resetMocks();
    vi.stubEnv('VITE_API_URL', mockApiUrl);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    resetMocks();
  });

  describe('Successful API Responses', () => {
    it('should handle valid API response with dropzones', async () => {
      const mockDropzones = [
        createMockDropzone({ id: 'dz-1', name: 'Test Dropzone 1' }),
        createMockDropzone({ id: 'dz-2', name: 'Test Dropzone 2' }),
      ];

      mockFetch({ data: mockDropzones });

      const request = new Request('http://localhost/?q=test');
      const response = await homeLoader({ request, params: {}, context: {} });

      const data = response as HomeLoaderData;
      const resolvedDropzones = await data.dropzones;

      expect(resolvedDropzones).toHaveLength(2);
      expect(resolvedDropzones[0]?.name).toBe('Test Dropzone 1');
      expect(resolvedDropzones[1]?.name).toBe('Test Dropzone 2');
    });

    it('should handle empty successful response', async () => {
      mockFetch({ data: [] });

      const request = new Request('http://localhost/?q=nonexistent');
      const response = await homeLoader({ request, params: {}, context: {} });

      const data = response as HomeLoaderData;
      const resolvedDropzones = await data.dropzones;

      expect(resolvedDropzones).toHaveLength(0);
      expect(Array.isArray(resolvedDropzones)).toBe(true);
    });

    it('should handle API response with partial data', async () => {
      const partialDropzone = {
        id: 'dz-partial',
        name: 'Partial Dropzone',
        country: 'Test Country',
        region: 'Test Region',
        latitude: 40.0,
        longitude: -120.0,
        // Missing some optional fields
      };

      mockFetch({ data: [partialDropzone] });

      const request = new Request('http://localhost/?q=test');
      const response = await homeLoader({ request, params: {}, context: {} });

      const data = response as HomeLoaderData;
      const resolvedDropzones = await data.dropzones;

      expect(resolvedDropzones).toHaveLength(1);
      expect(resolvedDropzones[0]?.id).toBe('dz-partial');
      expect(resolvedDropzones[0]?.name).toBe('Partial Dropzone');
    });

    it('should handle large API responses efficiently', async () => {
      const manyDropzones = Array.from({ length: 1000 }, (_, i) =>
        createMockDropzone({ id: `dz-${i}`, name: `Dropzone ${i}` })
      );

      mockFetch({ data: manyDropzones });

      const request = new Request('http://localhost/');
      const response = await homeLoader({ request, params: {}, context: {} });

      const data = response as HomeLoaderData;
      const resolvedDropzones = await data.dropzones;

      expect(resolvedDropzones).toHaveLength(1000);
      expect(resolvedDropzones[0]?.name).toBe('Dropzone 0');
      expect(resolvedDropzones[999]?.name).toBe('Dropzone 999');
    });
  });

  describe('Error Response Handling', () => {
    it('should handle 404 Not Found responses', async () => {
      mockFetch({ error: 'Not Found' }, 404);

      const request = new Request('http://localhost/?q=test');

      await expect(async () => {
        const response = await homeLoader({ request, params: {}, context: {} });
        const data = response as HomeLoaderData;
        await data.dropzones;
      }).rejects.toBeInstanceOf(Response);
    });

    it('should handle 500 Internal Server Error responses', async () => {
      mockFetch({ error: 'Internal Server Error' }, 500);

      const request = new Request('http://localhost/?q=test');

      await expect(async () => {
        const response = await homeLoader({ request, params: {}, context: {} });
        const data = response as HomeLoaderData;
        await data.dropzones;
      }).rejects.toBeInstanceOf(Response);
    });

    it('should handle 429 Rate Limit responses', async () => {
      mockFetch({ error: 'Too Many Requests' }, 429);

      const request = new Request('http://localhost/?q=test');

      await expect(async () => {
        const response = await homeLoader({ request, params: {}, context: {} });
        const data = response as HomeLoaderData;
        await data.dropzones;
      }).rejects.toBeInstanceOf(Response);
    });

    it('should handle 400 Bad Request responses', async () => {
      mockFetch(
        { error: 'Bad Request', message: 'Invalid query parameters' },
        400
      );

      const request = new Request('http://localhost/?invalidParam=test');

      await expect(async () => {
        const response = await homeLoader({ request, params: {}, context: {} });
        const data = response as HomeLoaderData;
        await data.dropzones;
      }).rejects.toBeInstanceOf(Response);
    });

    it('should handle network connection errors', async () => {
      global.fetch = vi.fn().mockRejectedValue(new Error('Network error'));

      const request = new Request('http://localhost/?q=test');
      const response = await homeLoader({ request, params: {}, context: {} });
      const data = response as HomeLoaderData;

      await expect(data.dropzones).rejects.toThrow('Network error');
      await expect(data.markers).rejects.toThrow('Network error');

      // Clean up
      vi.restoreAllMocks();
      global.fetch = vi.fn();
    });

    it('should handle timeout errors', async () => {
      global.fetch = vi
        .fn()
        .mockImplementation(
          () =>
            new Promise((_, reject) =>
              setTimeout(() => reject(new Error('Request timeout')), 100)
            )
        );

      const request = new Request('http://localhost/?q=test');
      const response = await homeLoader({ request, params: {}, context: {} });
      const data = response as HomeLoaderData;

      await expect(data.dropzones).rejects.toThrow('Request timeout');
      await expect(data.markers).rejects.toThrow('Request timeout');

      // Clean up
      vi.restoreAllMocks();
      global.fetch = vi.fn();
    });
  });

  describe('Malformed Response Handling', () => {
    it('should handle invalid JSON responses', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: () => Promise.reject(new Error('Invalid JSON')),
        text: () => Promise.resolve('Not valid JSON'),
      } as Response);

      const request = new Request('http://localhost/?q=test');
      const response = await homeLoader({ request, params: {}, context: {} });
      const data = response as HomeLoaderData;

      await expect(data.dropzones).rejects.toThrow('Invalid JSON');
      await expect(data.markers).rejects.toThrow('Invalid JSON');

      // Clean up
      vi.restoreAllMocks();
      global.fetch = vi.fn();
    });

    it('should handle responses with unexpected structure', async () => {
      mockFetch({
        unexpected: 'structure',
        missing: 'data field',
      });

      const request = new Request('http://localhost/?q=test');
      const response = await homeLoader({ request, params: {}, context: {} });

      const data = response as HomeLoaderData;
      const resolvedDropzones = await data.dropzones;

      // Should default to empty array when data field is missing
      expect(resolvedDropzones).toEqual([]);
    });

    it('should handle null or undefined data field', async () => {
      mockFetch({ data: null });

      const request = new Request('http://localhost/?q=test');
      const response = await homeLoader({ request, params: {}, context: {} });

      const data = response as HomeLoaderData;
      const resolvedDropzones = await data.dropzones;

      expect(resolvedDropzones).toEqual([]);
    });

    it('should handle responses with invalid dropzone objects', async () => {
      mockFetch({
        data: [
          { id: 'valid', name: 'Valid Dropzone', country: 'Test' },
          { invalid: 'object' }, // Missing required fields
          null, // Null entry
          { id: 'another-valid', name: 'Another Valid', country: 'Test' },
        ],
      });

      const request = new Request('http://localhost/?q=test');
      const response = await homeLoader({ request, params: {}, context: {} });

      const data = response as HomeLoaderData;
      const resolvedDropzones = await data.dropzones;

      // Should include the entire array as returned by API
      expect(resolvedDropzones).toHaveLength(4);
    });
  });

  describe('API Endpoint Variations', () => {
    it('should handle search API calls with various parameters', async () => {
      mockFetch({ data: [createMockDropzone()] });

      const testParams = [
        '?q=California',
        '?maxPrice=300',
        '?hasAff=true&isYearRound=true',
        '?q=Florida&maxPrice=400&hasAff=true&indoorTunnel=true',
        '?lat=40.7128&lng=-74.0060&radius=100',
      ];

      for (const params of testParams) {
        const request = new Request(`http://localhost/${params}`);
        const response = await homeLoader({ request, params: {}, context: {} });

        const data = response as HomeLoaderData;
        const resolvedDropzones = await data.dropzones;

        expect(Array.isArray(resolvedDropzones)).toBe(true);
        expect(fetch).toHaveBeenCalledWith(
          expect.stringContaining(`${mockApiUrl}/api/dropzones${params}`)
        );
      }
    });

    it('should handle markers API calls with limit parameter', async () => {
      const mockDropzones = [createMockDropzone({ id: 'dz-1' })];
      mockFetch({ data: mockDropzones });

      const request = new Request('http://localhost/?q=test');
      const response = await homeLoader({ request, params: {}, context: {} });

      const data = response as HomeLoaderData;
      const resolvedMarkers = await data.markers;

      expect(Array.isArray(resolvedMarkers)).toBe(true);
      expect(resolvedMarkers).toHaveLength(1);
      expect(resolvedMarkers[0]).toEqual({
        id: 'dz-1',
        name: expect.any(String),
        latitude: expect.any(Number),
        longitude: expect.any(Number),
      });

      // Should have called API with limit parameter for markers
      expect(fetch).toHaveBeenCalledWith(expect.stringContaining('limit=1000'));
    });

    it('should handle country-specific API calls', async () => {
      const mockDropzones = [createMockDropzone({ country: 'United States' })];
      mockFetch({ data: mockDropzones });

      const request = new Request('http://localhost/country/United%20States');
      const response = await countryLoader({
        request,
        params: { country: 'United States' },
        context: {},
      });

      const data = response as HomeLoaderData;
      const resolvedDropzones = await data.dropzones;

      expect(Array.isArray(resolvedDropzones)).toBe(true);
      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('/api/dropzones')
      );
    });
  });

  describe('Authentication and Session Handling', () => {
    it('should handle authenticated API calls for saved dropzones', async () => {
      mockFetch({ data: [{ id: 'dz-1' }, { id: 'dz-2' }] });

      const request = new Request('http://localhost/', {
        headers: { Cookie: 'session=valid-session-token' },
      });

      const response = await homeLoader({ request, params: {}, context: {} });
      const data = response as HomeLoaderData;

      // Should attempt to load saved dropzone IDs
      const resolvedSavedIds = await data.savedDropzoneIds;
      expect(Array.isArray(resolvedSavedIds)).toBe(true);
    });

    it('should handle unauthenticated users gracefully', async () => {
      mockFetch({ data: [createMockDropzone()] });

      const request = new Request('http://localhost/'); // No auth headers
      const response = await homeLoader({ request, params: {}, context: {} });

      const data = response as HomeLoaderData;
      const resolvedSavedIds = await data.savedDropzoneIds;

      expect(resolvedSavedIds).toEqual([]);
    });

    it('should handle authentication errors for saved dropzones', async () => {
      // Mock successful dropzones call but failed saved call
      global.fetch = vi.fn().mockImplementation(url => {
        if (url.includes('/api/saved')) {
          return Promise.resolve({
            ok: false,
            status: 401,
            json: () => Promise.resolve({ error: 'Unauthorized' }),
          });
        }
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () => Promise.resolve({ data: [createMockDropzone()] }),
        });
      });

      const request = new Request('http://localhost/', {
        headers: { Cookie: 'session=invalid-token' },
      });

      const response = await homeLoader({ request, params: {}, context: {} });
      const data = response as HomeLoaderData;

      // Dropzones should still load
      const resolvedDropzones = await data.dropzones;
      expect(Array.isArray(resolvedDropzones)).toBe(true);

      // Saved IDs should default to empty array on auth failure
      const resolvedSavedIds = await data.savedDropzoneIds;
      expect(resolvedSavedIds).toEqual([]);
    });
  });

  describe('Concurrent Request Handling', () => {
    it('should handle multiple simultaneous API calls', async () => {
      const mockDropzones = [createMockDropzone()];
      mockFetch({ data: mockDropzones });

      // Simulate multiple loaders called simultaneously
      const requests = [
        new Request('http://localhost/?q=test1'),
        new Request('http://localhost/?q=test2'),
        new Request('http://localhost/?q=test3'),
      ];

      const responses = await Promise.all(
        requests.map(request =>
          homeLoader({ request, params: {}, context: {} })
        )
      );

      expect(responses).toHaveLength(3);

      for (const response of responses) {
        const data = response as HomeLoaderData;
        const resolvedDropzones = await data.dropzones;
        expect(Array.isArray(resolvedDropzones)).toBe(true);
      }
    });

    it('should handle race conditions between dropzones and markers calls', async () => {
      const callOrder: string[] = [];

      global.fetch = vi.fn().mockImplementation(url => {
        if (url.includes('limit=1000')) {
          callOrder.push('markers');
          return new Promise(resolve =>
            setTimeout(
              () =>
                resolve({
                  ok: true,
                  status: 200,
                  json: () => Promise.resolve({ data: [createMockDropzone()] }),
                }),
              100
            )
          );
        } else {
          callOrder.push('dropzones');
          return Promise.resolve({
            ok: true,
            status: 200,
            json: () => Promise.resolve({ data: [createMockDropzone()] }),
          });
        }
      });

      const request = new Request('http://localhost/?q=test');
      const response = await homeLoader({ request, params: {}, context: {} });

      const data = response as HomeLoaderData;

      // Both should resolve successfully regardless of order
      const [resolvedDropzones, resolvedMarkers] = await Promise.all([
        data.dropzones,
        data.markers,
      ]);

      expect(Array.isArray(resolvedDropzones)).toBe(true);
      expect(Array.isArray(resolvedMarkers)).toBe(true);
      expect(callOrder).toContain('dropzones');
      expect(callOrder).toContain('markers');
    });
  });

  describe('Edge Cases and Resilience', () => {
    it('should handle very slow API responses', async () => {
      global.fetch = vi.fn().mockImplementation(
        () =>
          new Promise(
            resolve =>
              setTimeout(
                () =>
                  resolve({
                    ok: true,
                    status: 200,
                    json: () =>
                      Promise.resolve({ data: [createMockDropzone()] }),
                  }),
                2000
              ) // 2 second delay
          )
      );

      const request = new Request('http://localhost/?q=test');
      const response = await homeLoader({ request, params: {}, context: {} });

      const data = response as HomeLoaderData;
      const resolvedDropzones = await data.dropzones;

      expect(Array.isArray(resolvedDropzones)).toBe(true);
    });

    it('should handle API responses with unusual status codes', async () => {
      mockFetch({ data: [] }, 202); // Accepted but not typical for GET

      const request = new Request('http://localhost/?q=test');
      const response = await homeLoader({ request, params: {}, context: {} });

      const data = response as HomeLoaderData;
      const resolvedDropzones = await data.dropzones;

      expect(Array.isArray(resolvedDropzones)).toBe(true);
    });

    it('should handle responses with extra unexpected fields', async () => {
      mockFetch({
        data: [createMockDropzone()],
        meta: { totalCount: 1, page: 1 },
        extraField: 'unexpected',
        debug: { apiVersion: '1.0', timestamp: Date.now() },
      });

      const request = new Request('http://localhost/?q=test');
      const response = await homeLoader({ request, params: {}, context: {} });

      const data = response as HomeLoaderData;
      const resolvedDropzones = await data.dropzones;

      expect(Array.isArray(resolvedDropzones)).toBe(true);
      expect(resolvedDropzones).toHaveLength(1);
    });

    it('should handle API base URL configuration errors', async () => {
      vi.stubEnv('VITE_API_URL', ''); // Empty API URL

      const request = new Request('http://localhost/?q=test');
      const response = await homeLoader({ request, params: {}, context: {} });
      const data = response as HomeLoaderData;

      await expect(data.dropzones).rejects.toThrow();
      await expect(data.markers).rejects.toThrow();

      // Clean up
      vi.restoreAllMocks();
      global.fetch = vi.fn();
    });
  });
});
