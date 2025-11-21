import { vi } from 'vitest';

/**
 * Test utilities for web app tests
 */

// Default mock dropzone data
const defaultDropzoneData = {
  id: 'test-dropzone-1',
  name: 'Test Dropzone',
  country: 'United States',
  region: 'California',
  city: 'San Francisco',
  latitude: 37.7749,
  longitude: -122.4194,
  currency: 'USD',
  priceTandem: 200,
  priceAff: 300,
  website: 'https://test.example.com',
  phone: '555-1234',
  email: 'test@example.com',
  description: 'A test dropzone',
  altitudeMeters: 4000,
  aircraft: ['Cessna 182'],
  facilities: ['Restaurant', 'Pro Shop'],
  isYearRound: true,
  indoorTunnel: false,
  hasAff: true,
  rating: 4.5,
  openingMonths: null,
  logoUrl: null,
  photos: [],
  hasAccommodation: false,
  hasRestaurant: true,
  hasEquipmentRental: true,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

/**
 * Create a mock dropzone with optional overrides
 */
export function createMockDropzone(overrides: Partial<typeof defaultDropzoneData> = {}) {
  return {
    ...defaultDropzoneData,
    ...overrides,
  };
}

/**
 * Mock the global fetch function with a response
 */
export function mockFetch(responseData: unknown, options: { status?: number; ok?: boolean } = {}) {
  const { status = 200, ok = true } = options;

  const mockResponse = {
    ok,
    status,
    statusText: ok ? 'OK' : 'Error',
    json: () => Promise.resolve(responseData),
    text: () => Promise.resolve(JSON.stringify(responseData)),
    headers: new Headers(),
    url: '',
  } as Response;

  global.fetch = vi.fn().mockResolvedValue(mockResponse);

  return global.fetch;
}

/**
 * Reset all mocks to their initial state
 */
export function resetMocks() {
  vi.restoreAllMocks();
  vi.clearAllMocks();
}

/**
 * Create a mock request for testing loaders/actions
 */
export function createMockRequest(url: string, options: RequestInit = {}): Request {
  return new Request(`http://localhost${url}`, options);
}

/**
 * Create a mock form data for action tests
 */
export function createMockFormData(data: Record<string, string>): FormData {
  const formData = new FormData();
  Object.entries(data).forEach(([key, value]) => {
    formData.append(key, value);
  });
  return formData;
}
