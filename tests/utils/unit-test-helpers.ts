/**
 * Shared utilities for unit tests
 */

import { vi } from 'vitest';

declare global {
  var window: Window & typeof globalThis;
}

export interface MockDropzone {
  id: string;
  name: string;
  description: string;
  country: string;
  region: string;
  city: string | null;
  latitude: number;
  longitude: number;
  currency: string;
  priceTandem: number | null;
  priceAff: number | null;
  hasAff: boolean;
  isYearRound: boolean;
  indoorTunnel: boolean;
  email: string;
  website: string;
  phone: string;
  createdAt: Date;
  updatedAt: Date;
  altitude?: number;
  averageRating?: number;
  reviewCount?: number;
}

/**
 * Mocks the global fetch API for testing.
 * It can handle both simple URL strings and full Request objects.
 *
 * @param response The data to be returned in the mocked response.
 * @param status The HTTP status code of the mocked response.
 */
export const mockFetch = (response: unknown, status = 200) => {
  global.fetch = vi.fn().mockImplementation(() =>
    Promise.resolve({
      ok: status >= 200 && status < 300,
      status,
      json: () => Promise.resolve(response),
      text: () => Promise.resolve(JSON.stringify(response)),
    } as Response)
  );
};

/**
 * Reset all mocks
 */
export const resetMocks = () => {
  vi.clearAllMocks();
  vi.resetAllMocks();
};

/**
 * Create mock dropzone data
 */
export const createMockDropzone = (
  overrides: Partial<MockDropzone> = {}
): MockDropzone => ({
  id: 'test-dropzone-1',
  name: 'Test Dropzone',
  description: 'A great place for skydiving adventures.',
  country: 'United States',
  region: 'California',
  city: 'Test City',
  latitude: 37.7749,
  longitude: -122.4194,
  currency: 'USD',
  priceTandem: 250,
  priceAff: 400,
  hasAff: true,
  isYearRound: true,
  indoorTunnel: false,
  email: 'test@example.com',
  website: 'https://example.com',
  phone: '+1234567890',
  createdAt: new Date(),
  updatedAt: new Date(),
  ...overrides,
});

/**
 * Create mock user data
 */
export const createMockUser = (overrides = {}) => ({
  id: 'test-user-1',
  email: 'test@example.com',
  role: 'USER',
  createdAt: new Date(),
  updatedAt: new Date(),
  lastLogin: new Date(),
  ...overrides,
});

/**
 * Create mock API key data
 */
export const createMockApiKey = (overrides = {}) => ({
  id: 'test-api-key-1',
  name: 'Test API Key',
  key: 'sk_test_123456789',
  userId: 'test-user-1',
  lastUsed: new Date(),
  createdAt: new Date(),
  updatedAt: new Date(),
  ...overrides,
});

/**
 * Wait for a specified amount of time
 */
export const wait = (ms: number) =>
  new Promise(resolve => setTimeout(resolve, ms));

/**
 * Generate random test data
 */
export const generateRandomString = (length = 10) => {
  return Math.random()
    .toString(36)
    .substring(2, length + 2);
};

export const generateRandomNumber = (min = 0, max = 100) => {
  return Math.floor(Math.random() * (max - min + 1)) + min;
};

/**
 * Mock console methods for testing
 */
export const mockConsole = () => {
  const originalConsole = { ...console };

  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  return originalConsole;
};

/**
 * Mock localStorage for testing
 */
export const mockLocalStorage = () => {
  const localStorageMock = {
    getItem: vi.fn(),
    setItem: vi.fn(),
    removeItem: vi.fn(),
    clear: vi.fn(),
  };

  Object.defineProperty(globalThis, 'localStorage', {
    value: localStorageMock,
  });

  return localStorageMock;
};

/**
 * Mock window.location for testing
 */
export const mockLocation = (url = 'http://localhost:47200') => {
  const locationMock = new URL(url);
  Object.defineProperty(globalThis, 'location', {
    value: locationMock,
    writable: true,
  });

  return locationMock;
};
