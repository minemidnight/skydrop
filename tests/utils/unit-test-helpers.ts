/**
 * Shared utilities for unit tests
 */

import type { Dropzone, DropzonePricing, DropzonePricingAmount } from '@skydrop/types';
import { vi } from 'vitest';

declare global {
  var window: Window & typeof globalThis;
}

export type MockDropzone = Dropzone;

function formatPricingAmount(
  amount: number | null,
  currency: string
): DropzonePricingAmount | null {
  if (amount === null || Number.isNaN(amount)) {
    return null;
  }

  return {
    amount,
    currency,
    formatted: new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount),
  };
}

function buildPricing(
  currency: string,
  tandem: number | null,
  aff: number | null,
  overrides?: Partial<DropzonePricing>
): DropzonePricing {
  const tandemAmount = overrides?.tandem ?? formatPricingAmount(tandem, currency);
  const affAmount = overrides?.aff ?? formatPricingAmount(aff, currency);
  const amounts = [tandemAmount, affAmount].filter(
    (value): value is DropzonePricingAmount => value !== null
  );

  const sorted = [...amounts].sort((a, b) => a.amount - b.amount);

  return {
    currency,
    tandem: tandemAmount,
    aff: affAmount,
    minimum: overrides?.minimum ?? sorted[0] ?? null,
    maximum:
      overrides?.maximum ?? sorted[sorted.length - 1] ?? sorted[0] ?? null,
  };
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
): MockDropzone => {
  const currency = overrides.currency ?? 'USD';
  const priceTandem =
    overrides.priceTandem !== undefined ? overrides.priceTandem : 250;
  const priceAff = overrides.priceAff ?? 400;
  const createdAt = overrides.createdAt ?? new Date().toISOString();
  const updatedAt = overrides.updatedAt ?? new Date().toISOString();

  return {
    id: 'test-dropzone-1',
    name: 'Test Dropzone',
    description: 'A great place for skydiving adventures.',
    country: 'United States',
    region: 'California',
    city: 'Test City',
    latitude: 37.7749,
    longitude: -122.4194,
    currency,
    priceTandem,
    priceAff,
    pricing: buildPricing(currency, priceTandem, priceAff, overrides.pricing),
    website: 'https://example.com',
    phone: '+1234567890',
    email: 'test@example.com',
    altitudeMeters: 4000,
    aircraft: [],
    facilities: { gearRental: true, indoorTunnel: false },
    isYearRound: true,
    indoorTunnel: false,
    hasAff: true,
    rating: 4.5,
    openingMonths: null,
    logoUrl: null,
    photos: null,
    hasAccommodation: false,
    hasRestaurant: false,
    hasEquipmentRental: true,
    createdAt,
    updatedAt,
    ...overrides,
  };
};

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
