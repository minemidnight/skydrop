import '@testing-library/jest-dom/vitest';

import path from 'path';
import { cleanup } from '@testing-library/react';
import { config } from 'dotenv';
import { afterEach, vi, beforeAll } from 'vitest';

// Set up environment variables for SQLite BEFORE any Prisma imports
const testDbPath = path.join(__dirname, '..', '.test-db', 'test.db');
process.env.DB_PROVIDER = 'sqlite';
process.env.DATABASE_URL = `file:${testDbPath}`;

// Load environment variables from the root .env file for all web tests
config({ path: '../../.env' });

// Proper AbortController and AbortSignal polyfill for React Router v7
class MockAbortSignal {
  aborted = false;
  reason: any = undefined;
  onabort: (() => void) | null = null;

  constructor() {
    Object.setPrototypeOf(this, AbortSignal.prototype);
    Object.defineProperty(this, 'constructor', {
      value: AbortSignal,
      enumerable: false,
      writable: false,
      configurable: true,
    });
  }

  static abort(reason?: any): AbortSignal {
    const signal = new MockAbortSignal();
    signal.aborted = true;
    signal.reason = reason;
    return signal as any;
  }

  static timeout(ms: number): AbortSignal {
    const signal = new MockAbortSignal();
    setTimeout(() => {
      signal.aborted = true;
    }, ms);
    return signal as any;
  }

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

// Mock the `fetch` API globally for all tests with AbortSignal support
global.fetch = vi.fn((input, init) => {
  if (init?.signal) {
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
const ResizeObserverMock = vi.fn(() => ({
  observe: vi.fn(),
  unobserve: vi.fn(),
  disconnect: vi.fn(),
}));

vi.stubGlobal('ResizeObserver', ResizeObserverMock);

// Polyfill Request constructor to handle URLSearchParams properly
const OriginalRequest = global.Request;
global.Request = class Request extends OriginalRequest {
  constructor(input: RequestInfo | URL, init?: RequestInit) {
    if (init?.body && typeof init.body === 'object' && init.body.constructor.name === 'URLSearchParams') {
      const bodyString = (init.body as any).toString();
      const newInit = {
        ...init,
        body: bodyString,
        headers: {
          ...init.headers,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      };
      super(input, newInit);
    } else {
      super(input, init);
    }
  }
} as any;

// Mock the ~/lib/auth module globally to provide getSession
vi.mock('~/lib/auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('~/lib/auth')>();
  return {
    ...actual,
    getSession: vi.fn().mockResolvedValue({ user: null }),
  };
});

// Connect to the real SQLite database before all tests
// Also create a "guest user" that tests can reference for sessions
beforeAll(async () => {
  const { prisma } = await import('@skydrop/db');
  await prisma.$connect();

  // Create the guest user that tests reference
  // Tests use 'guest-user-id' as a placeholder for guest sessions
  try {
    await prisma.user.upsert({
      where: { id: 'guest-user-id' },
      update: {},
      create: {
        id: 'guest-user-id',
        email: 'guest@test.local',
        name: 'Guest Test User',
      },
    });
  } catch (error) {
    // User already exists or other error - continue
    console.log('Guest user setup:', error);
  }
});

// Ensure that we clean up the JSDOM environment after each test.
afterEach(async () => {
  cleanup();

  // Clear dropzone collection cache to prevent test interference
  const { clearDropzoneCollectionCache } = await import('~/lib/data-loaders');
  clearDropzoneCollectionCache();

  // Clean up database - delete all test data between tests
  const { prisma } = await import('@skydrop/db');
  try {
    // Delete in correct order to avoid FK constraint issues
    await prisma.savedDropzone.deleteMany();
    await prisma.review.deleteMany();
    await prisma.session.deleteMany();
    await prisma.dropzone.deleteMany();
    // Don't delete the guest user - it's needed for all tests
    await prisma.user.deleteMany({
      where: {
        id: { not: 'guest-user-id' },
      },
    });
  } catch (error) {
    // Ignore errors during cleanup
    console.warn('Database cleanup error:', error);
  }

  // Reset all mocks to prevent test interference
  vi.restoreAllMocks();
  // Reset fetch mock to default
  global.fetch = vi.fn();
  // Clear all mock call history
  vi.clearAllMocks();
});
