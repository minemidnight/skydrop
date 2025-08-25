import '@testing-library/jest-dom/vitest';

import { cleanup } from '@testing-library/react';
import { config } from 'dotenv';
import { AbortController } from 'node-abort-controller';
import { afterEach, vi } from 'vitest';

// Load environment variables from the root .env file for all web tests
config({ path: '../../.env' });

// Polyfill AbortController for React Router v7 and other fetch operations in JSDOM
global.AbortController = AbortController;

// Mock the `fetch` API globally for all tests
global.fetch = vi.fn();

// Mock for ResizeObserver, which is not implemented in JSDOM.
// Radix UI components may rely on this for layout calculations.
const ResizeObserverMock = vi.fn(() => ({
  observe: vi.fn(),
  unobserve: vi.fn(),
  disconnect: vi.fn(),
}));

vi.stubGlobal('ResizeObserver', ResizeObserverMock);

// Ensure that we clean up the JSDOM environment after each test.
afterEach(() => {
  cleanup();
  // Reset all mocks to prevent test interference
  vi.restoreAllMocks();
  // Reset fetch mock to default
  global.fetch = vi.fn();
});
