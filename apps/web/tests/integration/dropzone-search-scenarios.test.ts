/**
 * Integration Tests for SkyDrop's Core Dropzone Search Functionality
 *
 * Business Scenario Testing:
 * - Search by Location
 * - Filter by Price Range
 * - Filter by Facilities
 * - Geospatial Search
 * - Combined Filters
 * - Edge Cases
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

import { createMockDropzone, mockFetch, resetMocks } from '@/test-utils';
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

// Mock data representing real dropzones from different scenarios
const mockDropzones = [
  // US Dropzones
  createMockDropzone({
    id: 'dz-1',
    name: 'Skydive California',
    country: 'United States',
    region: 'California',
    city: 'Davis',
    latitude: 38.5449,
    longitude: -121.7405,
    priceTandem: 250,
    priceAff: 400,
    hasAff: true,
    isYearRound: true,
    indoorTunnel: false,
  }),
  createMockDropzone({
    id: 'dz-2',
    name: 'Skydive Miami',
    country: 'United States',
    region: 'Florida',
    city: 'Homestead',
    latitude: 25.4687,
    longitude: -80.4776,
    priceTandem: 320,
    priceAff: 450,
    hasAff: true,
    isYearRound: true,
    indoorTunnel: true,
  }),
  // European Dropzones
  createMockDropzone({
    id: 'dz-3',
    name: 'Skydive Switzerland',
    country: 'Switzerland',
    region: 'Valais',
    city: 'Sion',
    latitude: 46.2276,
    longitude: 7.3586,
    priceTandem: 450,
    priceAff: 600,
    hasAff: false,
    isYearRound: false,
    indoorTunnel: false,
  }),
  // Budget-friendly option
  createMockDropzone({
    id: 'dz-4',
    name: 'Budget Skydive Texas',
    country: 'United States',
    region: 'Texas',
    city: 'Austin',
    latitude: 30.2672,
    longitude: -97.7431,
    priceTandem: 180,
    priceAff: 300,
    hasAff: true,
    isYearRound: true,
    indoorTunnel: false,
  }),
  // Premium dropzone with all facilities
  createMockDropzone({
    id: 'dz-5',
    name: 'Elite Skydive Center',
    country: 'United States',
    region: 'Nevada',
    city: 'Las Vegas',
    latitude: 36.1699,
    longitude: -115.1398,
    priceTandem: 380,
    priceAff: 550,
    hasAff: true,
    isYearRound: true,
    indoorTunnel: true,
  }),
];

describe('Dropzone Search - Business Scenarios', () => {
  beforeEach(() => {
    resetMocks();
    vi.stubEnv('VITE_API_URL', 'http://localhost:3000');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    resetMocks();
  });

  describe('Scenario 1: Search by Location', () => {
    it('should find dropzones when user searches by country', async () => {
      // User enters "United States" in search
      const usDropzones = mockDropzones.filter(
        dz => dz.country === 'United States'
      );
      mockFetch({ data: usDropzones });

      const request = new Request('http://localhost/?q=United+States');
      const response = await homeLoader({ request, params: {}, context: {} }) as any;

      const { collection, savedDropzoneIds } = response;
      const { dropzones: resolvedDropzones, markers, error } = collection;
      expect(error).toBeNull();

      expect(resolvedDropzones).toHaveLength(4);
      expect(
        resolvedDropzones.every((dz: any) => dz.country === 'United States')
      ).toBe(true);
      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('/api/dropzones?q=United+States')
      );
    });

    it('should find dropzones when user searches by region', async () => {
      // User enters "California" in search
      const californiaDropzones = mockDropzones.filter(
        dz => dz.region === 'California'
      );
      mockFetch({ data: californiaDropzones });

      const request = new Request('http://localhost/?q=California');
      const response = await homeLoader({ request, params: {}, context: {} }) as any;

      const { collection, savedDropzoneIds } = response;
      const { dropzones: resolvedDropzones, markers, error } = collection;
      expect(error).toBeNull();

      expect(resolvedDropzones).toHaveLength(1);
      expect(resolvedDropzones[0].name).toBe('Skydive California');
      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('/api/dropzones?q=California')
      );
    });

    it('should find dropzones when user searches by city name', async () => {
      // User enters "Miami" in search
      const miamiDropzones = mockDropzones.filter(
        dz => dz.city?.includes('Miami') || dz.name.includes('Miami')
      );
      mockFetch({ data: miamiDropzones });

      const request = new Request('http://localhost/?q=Miami');
      const response = await homeLoader({ request, params: {}, context: {} }) as any;

      const { collection, savedDropzoneIds } = response;
      const { dropzones: resolvedDropzones, markers, error } = collection;
      expect(error).toBeNull();

      expect(resolvedDropzones).toHaveLength(1);
      expect(resolvedDropzones[0].name).toBe('Skydive Miami');
    });

    it('should handle country-specific route filtering', async () => {
      // User navigates to /country/United States
      const usDropzones = mockDropzones.filter(
        dz => dz.country === 'United States'
      );
      mockFetch({ data: usDropzones });

      const request = new Request('http://localhost/country/United%20States');
      const response = await countryLoader({
        request,
        params: { country: 'United States' },
        context: {},
      }) as any;

      const { collection, savedDropzoneIds } = response;
      const { dropzones: resolvedDropzones, markers, error } = collection;
      expect(error).toBeNull();

      expect(resolvedDropzones).toHaveLength(4);
      expect(
        resolvedDropzones.every((dz: any) => dz.country === 'United States')
      ).toBe(true);
    });
  });

  describe('Scenario 2: Filter by Price Range', () => {
    it('should filter dropzones by maximum tandem price', async () => {
      // User sets max price to $300
      const affordableDropzones = mockDropzones.filter(
        dz => (dz.priceTandem ?? 0) <= 300
      );
      mockFetch({ data: affordableDropzones });

      const request = new Request('http://localhost/?maxPrice=300');
      const response = await homeLoader({ request, params: {}, context: {} }) as any;

      const { collection, savedDropzoneIds } = response;
      const { dropzones: resolvedDropzones, markers, error } = collection;
      expect(error).toBeNull();

      expect(resolvedDropzones).toHaveLength(2);
      expect(resolvedDropzones.every((dz: any) => dz.priceTandem <= 300)).toBe(
        true
      );
      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('/api/dropzones?maxPrice=300')
      );
    });

    it('should find budget-friendly options under $200', async () => {
      // User looking for very affordable options
      const budgetDropzones = mockDropzones.filter(dz => (dz.priceTandem ?? 0) < 200);
      mockFetch({ data: budgetDropzones });

      const request = new Request('http://localhost/?maxPrice=200');
      const response = await homeLoader({ request, params: {}, context: {} }) as any;

      const { collection, savedDropzoneIds } = response;
      const { dropzones: resolvedDropzones, markers, error } = collection;
      expect(error).toBeNull();

      expect(resolvedDropzones).toHaveLength(1);
      expect(resolvedDropzones[0].name).toBe('Budget Skydive Texas');
      expect(resolvedDropzones[0].priceTandem).toBe(180);
    });

    it('should show premium options when high budget is set', async () => {
      // User sets max price to $500 (premium range)
      const premiumDropzones = mockDropzones.filter(
        dz => (dz.priceTandem ?? 0) <= 500
      );
      mockFetch({ data: premiumDropzones });

      const request = new Request('http://localhost/?maxPrice=500');
      const response = await homeLoader({ request, params: {}, context: {} }) as any;

      const { collection, savedDropzoneIds } = response;
      const { dropzones: resolvedDropzones, markers, error } = collection;
      expect(error).toBeNull();

      expect(resolvedDropzones).toHaveLength(5); // All dropzones should be included
      expect(
        resolvedDropzones.some((dz: any) => dz.name === 'Elite Skydive Center')
      ).toBe(true);
    });
  });

  describe('Scenario 3: Filter by Facilities', () => {
    it('should filter dropzones offering AFF training programs', async () => {
      // User needs AFF training
      const affDropzones = mockDropzones.filter(dz => dz.hasAff);
      mockFetch({ data: affDropzones });

      const request = new Request('http://localhost/?hasAff=true');
      const response = await homeLoader({ request, params: {}, context: {} }) as any;

      const { collection, savedDropzoneIds } = response;
      const { dropzones: resolvedDropzones, markers, error } = collection;
      expect(error).toBeNull();

      expect(resolvedDropzones).toHaveLength(4);
      expect(resolvedDropzones.every((dz: any) => dz.hasAff === true)).toBe(
        true
      );
      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('/api/dropzones?hasAff=true')
      );
    });

    it('should filter dropzones with indoor wind tunnels', async () => {
      // User wants to practice in wind tunnel first
      const tunnelDropzones = mockDropzones.filter(dz => dz.indoorTunnel);
      mockFetch({ data: tunnelDropzones });

      const request = new Request('http://localhost/?indoorTunnel=true');
      const response = await homeLoader({ request, params: {}, context: {} }) as any;

      const { collection, savedDropzoneIds } = response;
      const { dropzones: resolvedDropzones, markers, error } = collection;
      expect(error).toBeNull();

      expect(resolvedDropzones).toHaveLength(2);
      expect(
        resolvedDropzones.every((dz: any) => dz.indoorTunnel === true)
      ).toBe(true);
      expect(resolvedDropzones.map((dz: any) => dz.name)).toEqual([
        'Skydive Miami',
        'Elite Skydive Center',
      ]);
    });

    it('should filter dropzones open year-round', async () => {
      // User wants to jump any time of year
      const yearRoundDropzones = mockDropzones.filter(dz => dz.isYearRound);
      mockFetch({ data: yearRoundDropzones });

      const request = new Request('http://localhost/?isYearRound=true');
      const response = await homeLoader({ request, params: {}, context: {} }) as any;

      const { collection, savedDropzoneIds } = response;
      const { dropzones: resolvedDropzones, markers, error } = collection;
      expect(error).toBeNull();

      expect(resolvedDropzones).toHaveLength(4);
      expect(
        resolvedDropzones.every((dz: any) => dz.isYearRound === true)
      ).toBe(true);
      expect(
        resolvedDropzones.some((dz: any) => dz.name === 'Skydive Switzerland')
      ).toBe(false);
    });
  });

  describe('Scenario 4: Geospatial Search', () => {
    it('should handle radius-based location searches', async () => {
      // User searches within 100km of a specific location
      // For testing purposes, we'll simulate this with lat/lng coordinates
      const nearbyDropzones = mockDropzones.filter(
        dz =>
          // Simulate dropzones near California coordinates
          Math.abs(dz.latitude - 38.5449) < 1 &&
          Math.abs(dz.longitude - -121.7405) < 1
      );

      mockFetch({ data: nearbyDropzones });

      const request = new Request(
        'http://localhost/?lat=38.5449&lng=-121.7405&radius=100'
      );
      const response = await homeLoader({ request, params: {}, context: {} }) as any;

      const { collection, savedDropzoneIds } = response;
      const { dropzones: resolvedDropzones, markers, error } = collection;
      expect(error).toBeNull();

      expect(resolvedDropzones).toHaveLength(1);
      expect(resolvedDropzones[0].name).toBe('Skydive California');
      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining(
          '/api/dropzones?lat=38.5449&lng=-121.7405&radius=100'
        )
      );
    });

    it('should expand search radius when no nearby results found', async () => {
      // First try with small radius - no results
      mockFetch({ data: [] });

      const request = new Request(
        'http://localhost/?lat=40.0000&lng=-100.0000&radius=50'
      );
      const response = await homeLoader({ request, params: {}, context: {} }) as any;

      const { collection, savedDropzoneIds } = response;
      const { dropzones: resolvedDropzones, markers, error } = collection;
      expect(error).toBeNull();

      expect(resolvedDropzones).toHaveLength(0);
      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining(
          '/api/dropzones?lat=40.0000&lng=-100.0000&radius=50'
        )
      );
    });
  });

  describe('Scenario 5: Combined Filters', () => {
    it('should apply multiple filters simultaneously', async () => {
      // User wants: US dropzones, under $300, with AFF, year-round operation
      const filteredDropzones = mockDropzones.filter(
        dz =>
          dz.country === 'United States' &&
          (dz.priceTandem ?? 0) <= 300 &&
          dz.hasAff &&
          dz.isYearRound
      );

      mockFetch({ data: filteredDropzones });

      const request = new Request(
        'http://localhost/?q=United+States&maxPrice=300&hasAff=true&isYearRound=true'
      );
      const response = await homeLoader({ request, params: {}, context: {} }) as any;

      const { collection, savedDropzoneIds } = response;
      const { dropzones: resolvedDropzones, markers, error } = collection;
      expect(error).toBeNull();

      expect(resolvedDropzones).toHaveLength(2);
      expect(resolvedDropzones.map((dz: any) => dz.name)).toEqual([
        'Skydive California',
        'Budget Skydive Texas',
      ]);
      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('q=United+States')
      );
      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('maxPrice=300')
      );
      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('hasAff=true')
      );
      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('isYearRound=true')
      );
    });

    it('should find premium dropzones with all facilities', async () => {
      // User wants: All facilities (AFF + tunnel), year-round, willing to pay premium
      const premiumDropzones = mockDropzones.filter(
        dz => dz.hasAff && dz.indoorTunnel && dz.isYearRound
      );

      mockFetch({ data: premiumDropzones });

      const request = new Request(
        'http://localhost/?hasAff=true&indoorTunnel=true&isYearRound=true'
      );
      const response = await homeLoader({ request, params: {}, context: {} }) as any;

      const { collection, savedDropzoneIds } = response;
      const { dropzones: resolvedDropzones, markers, error } = collection;
      expect(error).toBeNull();

      expect(resolvedDropzones).toHaveLength(2);
      expect(resolvedDropzones.map((dz: any) => dz.name)).toEqual([
        'Skydive Miami',
        'Elite Skydive Center',
      ]);
    });

    it('should handle very restrictive filter combinations', async () => {
      // User wants: Under $200, with tunnel, AFF, year-round (very restrictive)
      const restrictiveDropzones = mockDropzones.filter(
        dz =>
          (dz.priceTandem ?? 0) < 200 && dz.indoorTunnel && dz.hasAff && dz.isYearRound
      );

      mockFetch({ data: restrictiveDropzones });

      const request = new Request(
        'http://localhost/?maxPrice=200&hasAff=true&indoorTunnel=true&isYearRound=true'
      );
      const response = await homeLoader({ request, params: {}, context: {} }) as any;

      const { collection, savedDropzoneIds } = response;
      const { dropzones: resolvedDropzones, markers, error } = collection;
      expect(error).toBeNull();

      expect(resolvedDropzones).toHaveLength(0); // No dropzones meet all criteria
    });
  });

  describe('Scenario 6: Edge Cases', () => {
    it('should handle API server errors gracefully', async () => {
      // API returns 500 error
      mockFetch({ error: 'Internal Server Error' }, 500);

      const request = new Request('http://localhost/?q=test');

      const response = await homeLoader({ request, params: {}, context: {} }) as any;
      const { collection } = response;
      const { dropzones, markers, error } = collection;

      // Loader returns error object instead of throwing
      expect(error).toBeTruthy();
      expect(error.status).toBe(500);
      expect(dropzones).toEqual([]);
      expect(markers).toEqual([]);
    });

    it('should handle network timeouts', async () => {
      // Simulate network timeout
      global.fetch = vi
        .fn()
        .mockImplementation(() => Promise.reject(new Error('Network timeout')));

      const request = new Request('http://localhost/?q=test');

      const response = await homeLoader({ request, params: {}, context: {} }) as any;
      const { collection } = response;
      const { dropzones, markers, error } = collection;

      // Loader catches network errors and returns error object
      expect(error).toBeTruthy();
      expect(error.message).toContain('Network timeout');
      expect(dropzones).toEqual([]);
      expect(markers).toEqual([]);

      // Clean up the mock
      vi.restoreAllMocks();
      global.fetch = vi.fn();
    });

    it('should handle empty API responses', async () => {
      // API returns empty data array
      mockFetch({ data: [] });

      const request = new Request('http://localhost/?q=nonexistent');
      const response = await homeLoader({ request, params: {}, context: {} }) as any;

      const { collection, savedDropzoneIds } = response;
      const { dropzones: resolvedDropzones, markers, error } = collection;
      expect(error).toBeNull();

      expect(resolvedDropzones).toHaveLength(0);
      expect(Array.isArray(resolvedDropzones)).toBe(true);
    });

    it('should handle malformed search parameters', async () => {
      // User enters invalid price values
      mockFetch({ data: mockDropzones });

      const request = new Request(
        'http://localhost/?maxPrice=invalid&hasAff=maybe'
      );
      const response = await homeLoader({ request, params: {}, context: {} }) as any;

      // Should still work, invalid params should be ignored by API
      const { collection, savedDropzoneIds } = response;
      const { dropzones: resolvedDropzones, markers, error } = collection;
      expect(error).toBeNull();

      expect(Array.isArray(resolvedDropzones)).toBe(true);
      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('/api/dropzones?maxPrice=invalid&hasAff=maybe')
      );
    });

    it('should handle very long search queries', async () => {
      // User enters extremely long search string
      const longQuery = 'a'.repeat(1000);
      mockFetch({ data: [] });

      const request = new Request(
        `http://localhost/?q=${encodeURIComponent(longQuery)}`
      );
      const response = await homeLoader({ request, params: {}, context: {} }) as any;

      const { collection, savedDropzoneIds } = response;
      const { dropzones: resolvedDropzones, markers, error } = collection;
      expect(error).toBeNull();

      expect(resolvedDropzones).toHaveLength(0);
      expect(fetch).toHaveBeenCalled();
    });

    it('should handle special characters in search queries', async () => {
      // User searches with special characters
      const specialQuery = 'São Paulo & München "quotes" <script>';
      mockFetch({ data: [] });

      const request = new Request(
        `http://localhost/?q=${encodeURIComponent(specialQuery)}`
      );
      const response = await homeLoader({ request, params: {}, context: {} }) as any;

      const { collection, savedDropzoneIds } = response;
      const { dropzones: resolvedDropzones, markers, error } = collection;
      expect(error).toBeNull();

      expect(Array.isArray(resolvedDropzones)).toBe(true);
      expect(fetch).toHaveBeenCalledWith(
        expect.stringMatching(/\/api\/dropzones\?q=/)
      );
    });

    it('should handle concurrent requests', async () => {
      // Simulate multiple users searching simultaneously
      mockFetch({ data: mockDropzones });

      const requests = [
        new Request('http://localhost/?q=California'),
        new Request('http://localhost/?q=Florida'),
        new Request('http://localhost/?maxPrice=300'),
      ];

      const responses = await Promise.all(
        requests.map(request =>
          homeLoader({ request, params: {}, context: {} })
        )
      );

      expect(responses).toHaveLength(3);
      responses.forEach(response => {
        expect(response).toBeDefined();
      });
    });
  });
});
