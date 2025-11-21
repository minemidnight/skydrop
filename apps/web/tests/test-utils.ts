import { vi } from 'vitest';

/**
 * Test utilities for web app tests
 */

// Default mock dropzone data matching the schema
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
  pricing: {
    currency: 'USD',
    tandem: { amount: 200, currency: 'USD', formatted: '$200' },
    aff: { amount: 300, currency: 'USD', formatted: '$300' },
    minimum: null,
    maximum: null,
  },
  website: 'https://test.example.com',
  phone: '555-1234',
  email: 'test@example.com',
  description: 'A test dropzone',
  altitudeMeters: 4000,
  aircraft: [{ type: 'Cessna 182', capacity: null, registration: null }],
  facilities: { gearRental: true, restaurant: true },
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
 * Automatically generates pricing object if priceTandem/priceAff are provided
 */
export function createMockDropzone(overrides: Partial<typeof defaultDropzoneData> & Record<string, unknown> = {}) {
  const merged = {
    ...defaultDropzoneData,
    ...overrides,
  };

  // Generate pricing object if priceTandem or priceAff are overridden
  if (overrides.priceTandem !== undefined || overrides.priceAff !== undefined) {
    const currency = (overrides.currency as string) || defaultDropzoneData.currency;
    merged.pricing = {
      currency,
      tandem: merged.priceTandem
        ? { amount: merged.priceTandem, currency, formatted: `$${merged.priceTandem}` }
        : null,
      aff: merged.priceAff
        ? { amount: merged.priceAff, currency, formatted: `$${merged.priceAff}` }
        : null,
      minimum: null,
      maximum: null,
    };
  }

  return merged;
}

/**
 * Mock the global fetch function with a response
 * Automatically wraps data in API response format if needed
 */
export function mockFetch(responseData: unknown, options: { status?: number; ok?: boolean } = {}) {
  const { status = 200, ok = true } = options;

  // Wrap in API format if it looks like raw data
  let formattedData = responseData;
  if (responseData && typeof responseData === 'object' && 'data' in responseData) {
    // Add meta if missing
    const asObj = responseData as Record<string, unknown>;
    if (!asObj.meta && Array.isArray(asObj.data)) {
      formattedData = {
        data: asObj.data,
        meta: {
          total: (asObj.data as unknown[]).length,
          limit: 20,
          offset: 0,
          hasMore: false,
        },
      };
    }
  }

  const mockResponse = {
    ok,
    status,
    statusText: ok ? 'OK' : 'Error',
    json: () => Promise.resolve(formattedData),
    text: () => Promise.resolve(JSON.stringify(formattedData)),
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
