import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

// Only polyfill AbortController if it's not already available
if (!global.AbortController) {
  const { AbortController } = require('node-abort-controller');
  global.AbortController = AbortController;
}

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
});