import '@testing-library/jest-dom/vitest';

import { cleanup } from '@testing-library/react';
import { config } from 'dotenv';
// import { AbortController } from 'node-abort-controller';
import { afterEach, vi, beforeAll } from 'vitest';

// Load environment variables from the root .env file for all web tests
config({ path: '../../.env' });

// Proper AbortController and AbortSignal polyfill for React Router v7
class MockAbortSignal {
  aborted = false;
  reason: any = undefined;
  onabort: (() => void) | null = null;

  constructor() {
    // Set up prototype chain properly for instanceof checks
    Object.setPrototypeOf(this, AbortSignal.prototype);
    // Make sure the constructor property is correct
    Object.defineProperty(this, 'constructor', {
      value: AbortSignal,
      enumerable: false,
      writable: false,
      configurable: true,
    });
  }

  // Add the abort method if it doesn't exist
  static abort(reason?: any): AbortSignal {
    const signal = new MockAbortSignal();
    signal.aborted = true;
    signal.reason = reason;
    return signal as any;
  }

  // Add timeout method if it doesn't exist
  static timeout(ms: number): AbortSignal {
    const signal = new MockAbortSignal();
    setTimeout(() => {
      signal.aborted = true;
    }, ms);
    return signal as any;
  }

  // Add any method if it doesn't exist
  static any(signals: AbortSignal[]): AbortSignal {
    const compositeSignal = new MockAbortSignal();
    signals.forEach(signal => {
      if (signal.aborted) {
        compositeSignal.aborted = true;
        compositeSignal.reason = signal.reason;
      }
    });
    return compositeSignal as any;
  }
}

// Apply the polyfills to global
global.AbortController = global.AbortController;
global.AbortSignal = MockAbortSignal as any;

// Ensure AbortController creates signals that pass instanceof checks
if (global.AbortController) {
  const OriginalAbortController = global.AbortController;
  global.AbortController = class extends OriginalAbortController {
    constructor() {
      super();
      // Replace the signal with our mock that passes instanceof checks
      (this as any).signal = new MockAbortSignal() as any;
    }
  };
}

// Mock the `fetch` API globally for all tests with AbortSignal support
global.fetch = vi.fn((input, init) => {
  // React Router v7 passes AbortSignal in fetch requests
  // Mock this to avoid AbortSignal compatibility issues
  if (init?.signal) {
    // Don't use the signal, just return a successful response
    return Promise.resolve({
      ok: true,
      status: 200,
      statusText: 'OK',
      json: () => Promise.resolve({}),
      text: () => Promise.resolve(''),
      headers: new Headers(),
      url: typeof input === 'string' ? input : input.url,
    } as Response);
  }

  return Promise.resolve({
    ok: true,
    status: 200,
    statusText: 'OK',
    json: () => Promise.resolve({}),
    text: () => Promise.resolve(''),
    headers: new Headers(),
    url: typeof input === 'string' ? input : input.url,
  } as Response);
});

// Mock for ResizeObserver, which is not implemented in JSDOM.
// Radix UI components may rely on this for layout calculations.
const ResizeObserverMock = vi.fn(() => ({
  observe: vi.fn(),
  unobserve: vi.fn(),
  disconnect: vi.fn(),
}));

vi.stubGlobal('ResizeObserver', ResizeObserverMock);

// Mock Prisma client for web tests
const mockPrisma = {
  dropzone: {
    create: vi.fn(),
    findMany: vi.fn(),
    findUnique: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
  },
  session: {
    create: vi.fn(),
    findMany: vi.fn(),
    findUnique: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
  },
  savedDropzone: {
    create: vi.fn(),
    findMany: vi.fn(),
    findUnique: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
  },
  user: {
    create: vi.fn(),
    findMany: vi.fn(),
    findUnique: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
  },
  review: {
    create: vi.fn(),
    findMany: vi.fn(),
    findUnique: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
  },
  weatherData: {
    create: vi.fn(),
    findMany: vi.fn(),
    findUnique: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
  },
  partnerApiKey: {
    create: vi.fn(),
    findMany: vi.fn(),
    findUnique: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
  },
  dropzoneSubmission: {
    create: vi.fn(),
    findMany: vi.fn(),
    findUnique: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
  },
  auditLog: {
    create: vi.fn(),
    findMany: vi.fn(),
    findUnique: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
  },
  apiKeyUsageLog: {
    create: vi.fn(),
    findMany: vi.fn(),
    findUnique: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
  },
  currencyRate: {
    create: vi.fn(),
    findMany: vi.fn(),
    findUnique: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
  },
};

// Mock the @skydrop/db module
vi.mock('@skydrop/db', () => ({
  prisma: mockPrisma,
}));

// Set up default mock implementations
beforeAll(() => {
  // Set up default mock returns for common operations
  mockPrisma.dropzone.create.mockResolvedValue({
    id: 'test-dropzone-id',
    name: 'Test Dropzone',
    country: 'United States',
    latitude: 40.7128,
    longitude: -74.006,
    description: 'Test dropzone',
  });

  mockPrisma.session.create.mockResolvedValue({
    id: 'test-session-id',
    data: {},
  });

  mockPrisma.savedDropzone.create.mockResolvedValue({
    id: 'test-saved-id',
    userId: 'test-user-id',
    dropzoneId: 'test-dropzone-id',
    sessionId: 'test-session-id',
  });

  mockPrisma.user.create.mockResolvedValue({
    id: 'test-user-id',
    email: 'test@example.com',
  });
});

// Ensure that we clean up the JSDOM environment after each test.
afterEach(() => {
  cleanup();
  // Reset all mocks to prevent test interference
  vi.restoreAllMocks();
  // Reset fetch mock to default
  global.fetch = vi.fn();
  // Clear all mock call history
  vi.clearAllMocks();
});
