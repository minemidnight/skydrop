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

// Note: Removed AbortController signal override as it's incompatible with Node.js 20+
// The native AbortController signal property is non-configurable and cannot be set
// Tests should work with the native implementation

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

// Polyfill Request constructor to handle URLSearchParams properly
// React Router v6 form submissions create Request objects with URLSearchParams bodies
// Node.js undici has issues with URLSearchParams in test environment
const OriginalRequest = global.Request;
global.Request = class Request extends OriginalRequest {
  constructor(input: RequestInfo | URL, init?: RequestInit) {
    // Convert URLSearchParams to string to avoid undici validation issues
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

// In-memory stores for mock data
const mockStores = {
  dropzones: new Map(),
  sessions: new Map(),
  savedDropzones: new Map(),
  users: new Map(),
  reviews: new Map(),
  weatherData: new Map(),
  partnerApiKeys: new Map(),
  dropzoneSubmissions: new Map(),
  auditLogs: new Map(),
  apiKeyUsageLogs: new Map(),
  currencyRates: new Map(),
};

// Helper to generate mock IDs
let mockIdCounter = 0;
const generateMockId = () => `mock-${++mockIdCounter}`;

// Mock Prisma client for web tests with proper return values
const mockPrisma = {
  dropzone: {
    create: vi.fn((args: any) => {
      const id = generateMockId();
      const data = {
        id,
        createdAt: new Date(),
        updatedAt: new Date(),
        // Set optional fields to null/false by default to match Prisma behavior
        altitude: null,
        averageRating: null,
        reviewCount: null,
        rating: null,
        indoorTunnel: null,
        city: null,
        region: null,
        description: null,
        // Boolean fields default to false
        hasAff: false,
        isYearRound: false,
        ...args.data
      };
      mockStores.dropzones.set(id, data);
      return Promise.resolve(data);
    }),
    findMany: vi.fn((args: any = {}) => {
      const items = Array.from(mockStores.dropzones.values());
      let filtered = items;

      if (args.where) {
        filtered = items.filter((item: any) => {
          if (args.where.id && item.id !== args.where.id) return false;
          if (args.where.id?.in && !args.where.id.in.includes(item.id)) return false;
          return true;
        });
      }

      if (args.include?.dropzone && args.include?.dropzone === true) {
        filtered = filtered.map((item: any) => ({
          ...item,
          dropzone: mockStores.dropzones.get(item.dropzoneId),
        }));
      }

      return Promise.resolve(filtered);
    }),
    findUnique: vi.fn((args: any) => {
      if (args.where.id) {
        return Promise.resolve(mockStores.dropzones.get(args.where.id) || null);
      }
      return Promise.resolve(null);
    }),
    update: vi.fn((args: any) => {
      const existing = mockStores.dropzones.get(args.where.id);
      if (!existing) return Promise.reject(new Error('Not found'));
      const updated = { ...existing, ...args.data, updatedAt: new Date() };
      mockStores.dropzones.set(args.where.id, updated);
      return Promise.resolve(updated);
    }),
    delete: vi.fn((args: any) => {
      const existing = mockStores.dropzones.get(args.where.id);
      if (!existing) return Promise.reject(new Error('Not found'));
      mockStores.dropzones.delete(args.where.id);
      // Cascade delete saved dropzones
      Array.from(mockStores.savedDropzones.entries()).forEach(([id, save]: [string, any]) => {
        if (save.dropzoneId === args.where.id) {
          mockStores.savedDropzones.delete(id);
        }
      });
      return Promise.resolve(existing);
    }),
    deleteMany: vi.fn((args: any = {}) => {
      const items = Array.from(mockStores.dropzones.entries());
      let count = 0;
      items.forEach(([id, item]: [string, any]) => {
        let shouldDelete = true;
        if (args.where?.id?.in && !args.where.id.in.includes(id)) {
          shouldDelete = false;
        }
        if (shouldDelete) {
          mockStores.dropzones.delete(id);
          count++;
        }
      });
      return Promise.resolve({ count });
    }),
  },
  session: {
    create: vi.fn((args: any) => {
      const id = args.data.id || generateMockId();
      const data = { id, createdAt: new Date(), ...args.data };
      mockStores.sessions.set(id, data);
      return Promise.resolve(data);
    }),
    findMany: vi.fn((args: any = {}) => {
      const items = Array.from(mockStores.sessions.values());
      return Promise.resolve(items);
    }),
    findUnique: vi.fn((args: any) => {
      if (args.where.id) {
        return Promise.resolve(mockStores.sessions.get(args.where.id) || null);
      }
      return Promise.resolve(null);
    }),
    update: vi.fn((args: any) => {
      const existing = mockStores.sessions.get(args.where.id);
      if (!existing) return Promise.reject(new Error('Not found'));
      const updated = { ...existing, ...args.data };
      mockStores.sessions.set(args.where.id, updated);
      return Promise.resolve(updated);
    }),
    delete: vi.fn((args: any) => {
      const existing = mockStores.sessions.get(args.where.id);
      if (!existing) return Promise.reject(new Error('Not found'));
      mockStores.sessions.delete(args.where.id);
      // CASCADE DELETE: Delete all savedDropzones for this session
      Array.from(mockStores.savedDropzones.entries()).forEach(([id, save]: [string, any]) => {
        if (save.sessionId === args.where.id) {
          mockStores.savedDropzones.delete(id);
        }
      });
      return Promise.resolve(existing);
    }),
    deleteMany: vi.fn((args: any = {}) => {
      let count = 0;
      if (args.where?.id) {
        if (mockStores.sessions.has(args.where.id)) {
          const sessionId = args.where.id;
          mockStores.sessions.delete(sessionId);
          // CASCADE DELETE: Delete all savedDropzones for this session
          Array.from(mockStores.savedDropzones.entries()).forEach(([id, save]: [string, any]) => {
            if (save.sessionId === sessionId) {
              mockStores.savedDropzones.delete(id);
            }
          });
          count = 1;
        }
      }
      return Promise.resolve({ count });
    }),
  },
  savedDropzone: {
    create: vi.fn((args: any) => {
      // Enforce foreign key constraint - user must exist (if userId is provided and not null)
      if (args.data.userId && !mockStores.users.has(args.data.userId)) {
        return Promise.reject(new Error('Foreign key constraint failed on the field: `userId`'));
      }

      // Enforce foreign key constraint - session must exist (if sessionId is provided and not null)
      if (args.data.sessionId && !mockStores.sessions.has(args.data.sessionId)) {
        return Promise.reject(new Error('Foreign key constraint failed on the field: `sessionId`'));
      }

      // Enforce foreign key constraint - dropzone must exist
      if (args.data.dropzoneId && !mockStores.dropzones.has(args.data.dropzoneId)) {
        return Promise.reject(new Error('Foreign key constraint failed on the field: `dropzoneId`'));
      }

      // Enforce unique constraint on userId_dropzoneId (when userId is not null)
      if (args.data.userId && args.data.dropzoneId) {
        const existingDuplicate = Array.from(mockStores.savedDropzones.values()).find(
          (item: any) => item.userId === args.data.userId && item.dropzoneId === args.data.dropzoneId
        );
        if (existingDuplicate) {
          return Promise.reject(new Error('Unique constraint failed on the constraint: `userId_dropzoneId`'));
        }
      }

      // Enforce unique constraint on sessionId_dropzoneId (when sessionId is not null)
      if (args.data.sessionId && args.data.dropzoneId) {
        const existingDuplicate = Array.from(mockStores.savedDropzones.values()).find(
          (item: any) => item.sessionId === args.data.sessionId && item.dropzoneId === args.data.dropzoneId
        );
        if (existingDuplicate) {
          return Promise.reject(new Error('Unique constraint failed on the constraint: `sessionId_dropzoneId`'));
        }
      }

      const id = generateMockId();
      // Use unique timestamps by adding mockIdCounter milliseconds
      const createdAt = new Date(Date.now() + mockIdCounter);
      const data = {
        id,
        createdAt,
        sessionId: null,
        userId: null,
        ...args.data
      };
      mockStores.savedDropzones.set(id, data);

      // Handle includes
      let result: any = { ...data };
      if (args.include) {
        if (args.include.dropzone && data.dropzoneId) {
          result.dropzone = mockStores.dropzones.get(data.dropzoneId) || null;
        }
        if (args.include.session && data.sessionId) {
          result.session = mockStores.sessions.get(data.sessionId) || null;
        }
        if (args.include.user && data.userId) {
          result.user = mockStores.users.get(data.userId) || null;
        }
      }

      return Promise.resolve(result);
    }),
    findMany: vi.fn((args: any = {}) => {
      const items = Array.from(mockStores.savedDropzones.values());
      let filtered = items;

      if (args.where) {
        filtered = items.filter((item: any) => {
          if (args.where.sessionId && item.sessionId !== args.where.sessionId) return false;
          if (args.where.userId && item.userId !== args.where.userId) return false;
          if (args.where.dropzoneId && item.dropzoneId !== args.where.dropzoneId) return false;

          // Support filtering by dropzone fields via relation
          if (args.where.dropzone) {
            const dropzone = mockStores.dropzones.get(item.dropzoneId);
            if (!dropzone) return false;
            if (args.where.dropzone.country && dropzone.country !== args.where.dropzone.country) return false;
            if (args.where.dropzone.indoorTunnel !== undefined && dropzone.indoorTunnel !== args.where.dropzone.indoorTunnel) return false;
          }

          if (args.where.OR) {
            const orMatch = args.where.OR.some((condition: any) => {
              if (condition.sessionId && item.sessionId === condition.sessionId) return true;
              if (condition.dropzoneId?.in && condition.dropzoneId.in.includes(item.dropzoneId)) return true;
              return false;
            });
            if (!orMatch) return false;
          }
          return true;
        });
      }

      // Apply orderBy for various fields
      if (args.orderBy) {
        filtered.sort((a: any, b: any) => {
          if (args.orderBy.createdAt) {
            const aTime = new Date(a.createdAt).getTime();
            const bTime = new Date(b.createdAt).getTime();
            return args.orderBy.createdAt === 'asc' ? aTime - bTime : bTime - aTime;
          }
          // Support nested orderBy for dropzone rating
          if (args.orderBy.dropzone?.rating) {
            const aDropzone = mockStores.dropzones.get(a.dropzoneId);
            const bDropzone = mockStores.dropzones.get(b.dropzoneId);
            const aRating = aDropzone?.rating || 0;
            const bRating = bDropzone?.rating || 0;
            return args.orderBy.dropzone.rating === 'asc' ? aRating - bRating : bRating - aRating;
          }
          return 0;
        });
      }

      // Apply skip (offset)
      if (args.skip) {
        filtered = filtered.slice(args.skip);
      }

      // Apply take (limit)
      if (args.take) {
        filtered = filtered.slice(0, args.take);
      }

      // Apply includes
      if (args.include) {
        filtered = filtered.map((item: any) => {
          const result: any = { ...item };
          if (args.include.dropzone && item.dropzoneId) {
            result.dropzone = mockStores.dropzones.get(item.dropzoneId) || null;
          }
          if (args.include.session && item.sessionId) {
            result.session = mockStores.sessions.get(item.sessionId) || null;
          }
          if (args.include.user && item.userId) {
            result.user = mockStores.users.get(item.userId) || null;
          }
          return result;
        });
      }

      // Apply select (if provided, only return selected fields)
      if (args.select) {
        filtered = filtered.map((item: any) => {
          const selected: any = {};
          Object.keys(args.select).forEach(key => {
            if (args.select[key]) {
              selected[key] = item[key];
            }
          });
          return selected;
        });
      }

      return Promise.resolve(filtered);
    }),
    findUnique: vi.fn((args: any) => {
      let found: any = null;

      if (args.where.id) {
        found = mockStores.savedDropzones.get(args.where.id);
      } else if (args.where.userId_dropzoneId) {
        found = Array.from(mockStores.savedDropzones.values()).find(
          (item: any) =>
            item.userId === args.where.userId_dropzoneId.userId &&
            item.dropzoneId === args.where.userId_dropzoneId.dropzoneId
        );
      }

      if (!found) {
        return Promise.resolve(null);
      }

      // Handle includes
      let result: any = { ...found };
      if (args.include) {
        if (args.include.dropzone && found.dropzoneId) {
          result.dropzone = mockStores.dropzones.get(found.dropzoneId) || null;
        }
        if (args.include.session && found.sessionId) {
          result.session = mockStores.sessions.get(found.sessionId) || null;
        }
        if (args.include.user && found.userId) {
          result.user = mockStores.users.get(found.userId) || null;
        }
      }

      return Promise.resolve(result);
    }),
    update: vi.fn((args: any) => {
      const existing = mockStores.savedDropzones.get(args.where.id);
      if (!existing) return Promise.reject(new Error('Not found'));
      const updated = { ...existing, ...args.data };
      mockStores.savedDropzones.set(args.where.id, updated);
      return Promise.resolve(updated);
    }),
    delete: vi.fn((args: any) => {
      const existing = mockStores.savedDropzones.get(args.where.id);
      if (!existing) return Promise.reject(new Error('Not found'));
      mockStores.savedDropzones.delete(args.where.id);
      return Promise.resolve(existing);
    }),
    deleteMany: vi.fn((args: any = {}) => {
      const items = Array.from(mockStores.savedDropzones.entries());
      let count = 0;

      if (!args.where || Object.keys(args.where).length === 0) {
        // Delete all if no where clause
        count = mockStores.savedDropzones.size;
        mockStores.savedDropzones.clear();
        return Promise.resolve({ count });
      }

      items.forEach(([id, item]: [string, any]) => {
        let shouldDelete = false;

        // If OR condition exists, ONLY check OR conditions
        if (args.where.OR) {
          shouldDelete = args.where.OR.some((condition: any) => {
            if (condition.sessionId && item.sessionId === condition.sessionId) return true;
            if (condition.userId && item.userId === condition.userId) return true;
            if (condition.dropzoneId?.in && condition.dropzoneId.in.includes(item.dropzoneId)) return true;
            return false;
          });
        } else {
          // Otherwise check AND conditions
          // First check if ALL conditions match
          let matches = true;

          if (args.where.id?.in !== undefined) {
            if (!args.where.id.in.includes(id)) matches = false;
          } else if (args.where.id !== undefined) {
            if (item.id !== args.where.id) matches = false;
          }

          if (args.where.sessionId !== undefined && item.sessionId !== args.where.sessionId) matches = false;
          if (args.where.userId !== undefined && item.userId !== args.where.userId) matches = false;
          if (args.where.dropzoneId !== undefined && item.dropzoneId !== args.where.dropzoneId) matches = false;

          shouldDelete = matches;
        }

        if (shouldDelete) {
          mockStores.savedDropzones.delete(id);
          count++;
        }
      });
      return Promise.resolve({ count });
    }),
    count: vi.fn((args: any = {}) => {
      const items = Array.from(mockStores.savedDropzones.values());
      let filtered = items;

      if (args.where) {
        filtered = items.filter((item: any) => {
          if (args.where.sessionId && item.sessionId !== args.where.sessionId) return false;
          if (args.where.userId && item.userId !== args.where.userId) return false;
          if (args.where.dropzoneId && item.dropzoneId !== args.where.dropzoneId) return false;
          return true;
        });
      }

      return Promise.resolve(filtered.length);
    }),
  },
  user: {
    create: vi.fn((args: any) => {
      const id = args.data.id || generateMockId();
      const data = { id, createdAt: new Date(), updatedAt: new Date(), ...args.data };
      mockStores.users.set(id, data);
      return Promise.resolve(data);
    }),
    findMany: vi.fn((args: any = {}) => {
      const items = Array.from(mockStores.users.values());
      let filtered = items;

      if (args.where?.email?.contains) {
        filtered = items.filter((item: any) =>
          item.email?.includes(args.where.email.contains)
        );
      }

      return Promise.resolve(filtered);
    }),
    findUnique: vi.fn((args: any) => {
      if (args.where.id) {
        return Promise.resolve(mockStores.users.get(args.where.id) || null);
      }
      if (args.where.email) {
        const found = Array.from(mockStores.users.values()).find(
          (item: any) => item.email === args.where.email
        );
        return Promise.resolve(found || null);
      }
      return Promise.resolve(null);
    }),
    update: vi.fn((args: any) => {
      const existing = mockStores.users.get(args.where.id);
      if (!existing) return Promise.reject(new Error('Not found'));
      const updated = { ...existing, ...args.data, updatedAt: new Date() };
      mockStores.users.set(args.where.id, updated);
      return Promise.resolve(updated);
    }),
    delete: vi.fn((args: any) => {
      const existing = mockStores.users.get(args.where.id);
      if (!existing) return Promise.reject(new Error('Not found'));
      mockStores.users.delete(args.where.id);
      // Cascade delete saved dropzones
      Array.from(mockStores.savedDropzones.entries()).forEach(([id, save]: [string, any]) => {
        if (save.userId === args.where.id) {
          mockStores.savedDropzones.delete(id);
        }
      });
      return Promise.resolve(existing);
    }),
    deleteMany: vi.fn((args: any = {}) => {
      const items = Array.from(mockStores.users.entries());
      let count = 0;
      items.forEach(([id, item]: [string, any]) => {
        let shouldDelete = false;
        if (args.where?.email?.contains && item.email?.includes(args.where.email.contains)) {
          shouldDelete = true;
        }
        if (shouldDelete) {
          mockStores.users.delete(id);
          count++;
        }
      });
      return Promise.resolve({ count });
    }),
  },
  review: {
    create: vi.fn((args: any) => {
      const id = generateMockId();
      const data = { id, createdAt: new Date(), ...args.data };
      mockStores.reviews.set(id, data);
      return Promise.resolve(data);
    }),
    findMany: vi.fn(() => Promise.resolve(Array.from(mockStores.reviews.values()))),
    findUnique: vi.fn((args: any) => {
      return Promise.resolve(mockStores.reviews.get(args.where.id) || null);
    }),
    update: vi.fn((args: any) => {
      const existing = mockStores.reviews.get(args.where.id);
      if (!existing) return Promise.reject(new Error('Not found'));
      const updated = { ...existing, ...args.data };
      mockStores.reviews.set(args.where.id, updated);
      return Promise.resolve(updated);
    }),
    delete: vi.fn((args: any) => {
      const existing = mockStores.reviews.get(args.where.id);
      if (!existing) return Promise.reject(new Error('Not found'));
      mockStores.reviews.delete(args.where.id);
      return Promise.resolve(existing);
    }),
    deleteMany: vi.fn(() => {
      const count = mockStores.reviews.size;
      mockStores.reviews.clear();
      return Promise.resolve({ count });
    }),
  },
  weatherData: {
    create: vi.fn((args: any) => {
      const id = generateMockId();
      const data = { id, ...args.data };
      mockStores.weatherData.set(id, data);
      return Promise.resolve(data);
    }),
    findMany: vi.fn(() => Promise.resolve(Array.from(mockStores.weatherData.values()))),
    findUnique: vi.fn((args: any) => {
      return Promise.resolve(mockStores.weatherData.get(args.where.id) || null);
    }),
    update: vi.fn((args: any) => {
      const existing = mockStores.weatherData.get(args.where.id);
      if (!existing) return Promise.reject(new Error('Not found'));
      const updated = { ...existing, ...args.data };
      mockStores.weatherData.set(args.where.id, updated);
      return Promise.resolve(updated);
    }),
    delete: vi.fn((args: any) => {
      const existing = mockStores.weatherData.get(args.where.id);
      if (!existing) return Promise.reject(new Error('Not found'));
      mockStores.weatherData.delete(args.where.id);
      return Promise.resolve(existing);
    }),
    deleteMany: vi.fn(() => {
      const count = mockStores.weatherData.size;
      mockStores.weatherData.clear();
      return Promise.resolve({ count });
    }),
  },
  partnerApiKey: {
    create: vi.fn((args: any) => {
      const id = generateMockId();
      const data = { id, ...args.data };
      mockStores.partnerApiKeys.set(id, data);
      return Promise.resolve(data);
    }),
    findMany: vi.fn(() => Promise.resolve(Array.from(mockStores.partnerApiKeys.values()))),
    findUnique: vi.fn((args: any) => {
      return Promise.resolve(mockStores.partnerApiKeys.get(args.where.id) || null);
    }),
    update: vi.fn((args: any) => {
      const existing = mockStores.partnerApiKeys.get(args.where.id);
      if (!existing) return Promise.reject(new Error('Not found'));
      const updated = { ...existing, ...args.data };
      mockStores.partnerApiKeys.set(args.where.id, updated);
      return Promise.resolve(updated);
    }),
    delete: vi.fn((args: any) => {
      const existing = mockStores.partnerApiKeys.get(args.where.id);
      if (!existing) return Promise.reject(new Error('Not found'));
      mockStores.partnerApiKeys.delete(args.where.id);
      return Promise.resolve(existing);
    }),
    deleteMany: vi.fn(() => {
      const count = mockStores.partnerApiKeys.size;
      mockStores.partnerApiKeys.clear();
      return Promise.resolve({ count });
    }),
  },
  dropzoneSubmission: {
    create: vi.fn((args: any) => {
      const id = generateMockId();
      const data = { id, ...args.data };
      mockStores.dropzoneSubmissions.set(id, data);
      return Promise.resolve(data);
    }),
    findMany: vi.fn(() => Promise.resolve(Array.from(mockStores.dropzoneSubmissions.values()))),
    findUnique: vi.fn((args: any) => {
      return Promise.resolve(mockStores.dropzoneSubmissions.get(args.where.id) || null);
    }),
    update: vi.fn((args: any) => {
      const existing = mockStores.dropzoneSubmissions.get(args.where.id);
      if (!existing) return Promise.reject(new Error('Not found'));
      const updated = { ...existing, ...args.data };
      mockStores.dropzoneSubmissions.set(args.where.id, updated);
      return Promise.resolve(updated);
    }),
    delete: vi.fn((args: any) => {
      const existing = mockStores.dropzoneSubmissions.get(args.where.id);
      if (!existing) return Promise.reject(new Error('Not found'));
      mockStores.dropzoneSubmissions.delete(args.where.id);
      return Promise.resolve(existing);
    }),
    deleteMany: vi.fn(() => {
      const count = mockStores.dropzoneSubmissions.size;
      mockStores.dropzoneSubmissions.clear();
      return Promise.resolve({ count });
    }),
  },
  auditLog: {
    create: vi.fn((args: any) => {
      const id = generateMockId();
      const data = { id, ...args.data };
      mockStores.auditLogs.set(id, data);
      return Promise.resolve(data);
    }),
    findMany: vi.fn(() => Promise.resolve(Array.from(mockStores.auditLogs.values()))),
    findUnique: vi.fn((args: any) => {
      return Promise.resolve(mockStores.auditLogs.get(args.where.id) || null);
    }),
    update: vi.fn((args: any) => {
      const existing = mockStores.auditLogs.get(args.where.id);
      if (!existing) return Promise.reject(new Error('Not found'));
      const updated = { ...existing, ...args.data };
      mockStores.auditLogs.set(args.where.id, updated);
      return Promise.resolve(updated);
    }),
    delete: vi.fn((args: any) => {
      const existing = mockStores.auditLogs.get(args.where.id);
      if (!existing) return Promise.reject(new Error('Not found'));
      mockStores.auditLogs.delete(args.where.id);
      return Promise.resolve(existing);
    }),
    deleteMany: vi.fn(() => {
      const count = mockStores.auditLogs.size;
      mockStores.auditLogs.clear();
      return Promise.resolve({ count });
    }),
  },
  apiKeyUsageLog: {
    create: vi.fn((args: any) => {
      const id = generateMockId();
      const data = { id, ...args.data };
      mockStores.apiKeyUsageLogs.set(id, data);
      return Promise.resolve(data);
    }),
    findMany: vi.fn(() => Promise.resolve(Array.from(mockStores.apiKeyUsageLogs.values()))),
    findUnique: vi.fn((args: any) => {
      return Promise.resolve(mockStores.apiKeyUsageLogs.get(args.where.id) || null);
    }),
    update: vi.fn((args: any) => {
      const existing = mockStores.apiKeyUsageLogs.get(args.where.id);
      if (!existing) return Promise.reject(new Error('Not found'));
      const updated = { ...existing, ...args.data };
      mockStores.apiKeyUsageLogs.set(args.where.id, updated);
      return Promise.resolve(updated);
    }),
    delete: vi.fn((args: any) => {
      const existing = mockStores.apiKeyUsageLogs.get(args.where.id);
      if (!existing) return Promise.reject(new Error('Not found'));
      mockStores.apiKeyUsageLogs.delete(args.where.id);
      return Promise.resolve(existing);
    }),
    deleteMany: vi.fn(() => {
      const count = mockStores.apiKeyUsageLogs.size;
      mockStores.apiKeyUsageLogs.clear();
      return Promise.resolve({ count });
    }),
  },
  currencyRate: {
    create: vi.fn((args: any) => {
      const id = generateMockId();
      const data = { id, ...args.data };
      mockStores.currencyRates.set(id, data);
      return Promise.resolve(data);
    }),
    findMany: vi.fn(() => Promise.resolve(Array.from(mockStores.currencyRates.values()))),
    findUnique: vi.fn((args: any) => {
      return Promise.resolve(mockStores.currencyRates.get(args.where.id) || null);
    }),
    update: vi.fn((args: any) => {
      const existing = mockStores.currencyRates.get(args.where.id);
      if (!existing) return Promise.reject(new Error('Not found'));
      const updated = { ...existing, ...args.data };
      mockStores.currencyRates.set(args.where.id, updated);
      return Promise.resolve(updated);
    }),
    delete: vi.fn((args: any) => {
      const existing = mockStores.currencyRates.get(args.where.id);
      if (!existing) return Promise.reject(new Error('Not found'));
      mockStores.currencyRates.delete(args.where.id);
      return Promise.resolve(existing);
    }),
    deleteMany: vi.fn(() => {
      const count = mockStores.currencyRates.size;
      mockStores.currencyRates.clear();
      return Promise.resolve({ count });
    }),
  },
  $transaction: vi.fn(async (callback: any) => {
    // Create snapshots of all stores for rollback
    const snapshots = {
      dropzones: new Map(mockStores.dropzones),
      sessions: new Map(mockStores.sessions),
      savedDropzones: new Map(mockStores.savedDropzones),
      users: new Map(mockStores.users),
      reviews: new Map(mockStores.reviews),
      weatherData: new Map(mockStores.weatherData),
      partnerApiKeys: new Map(mockStores.partnerApiKeys),
      dropzoneSubmissions: new Map(mockStores.dropzoneSubmissions),
      auditLogs: new Map(mockStores.auditLogs),
      apiKeyUsageLogs: new Map(mockStores.apiKeyUsageLogs),
      currencyRates: new Map(mockStores.currencyRates),
    };

    try {
      // Execute the transaction callback with a transaction client
      const txClient = {
        dropzone: mockPrisma.dropzone,
        session: mockPrisma.session,
        savedDropzone: mockPrisma.savedDropzone,
        user: mockPrisma.user,
        review: mockPrisma.review,
        weatherData: mockPrisma.weatherData,
        partnerApiKey: mockPrisma.partnerApiKey,
        dropzoneSubmission: mockPrisma.dropzoneSubmission,
        auditLog: mockPrisma.auditLog,
        apiKeyUsageLog: mockPrisma.apiKeyUsageLog,
        currencyRate: mockPrisma.currencyRate,
      };
      return await callback(txClient);
    } catch (error) {
      // Rollback: restore all stores to their snapshot state
      mockStores.dropzones = snapshots.dropzones;
      mockStores.sessions = snapshots.sessions;
      mockStores.savedDropzones = snapshots.savedDropzones;
      mockStores.users = snapshots.users;
      mockStores.reviews = snapshots.reviews;
      mockStores.weatherData = snapshots.weatherData;
      mockStores.partnerApiKeys = snapshots.partnerApiKeys;
      mockStores.dropzoneSubmissions = snapshots.dropzoneSubmissions;
      mockStores.auditLogs = snapshots.auditLogs;
      mockStores.apiKeyUsageLogs = snapshots.apiKeyUsageLogs;
      mockStores.currencyRates = snapshots.currencyRates;
      throw error;
    }
  }),
  $connect: vi.fn(() => Promise.resolve()),
  $disconnect: vi.fn(() => Promise.resolve()),
  $queryRaw: vi.fn((query: any) => {
    // Handle table introspection queries
    if (query && query[0] && query[0].includes('information_schema.tables')) {
      return Promise.resolve([
        { table_name: 'Dropzone' },
        { table_name: 'SavedDropzone' },
        { table_name: 'Session' },
        { table_name: 'User' },
      ]);
    }
    return Promise.resolve([]);
  }),
};

// Import the actual UserRole enum to re-export in the mock
import { UserRole } from '@skydrop/types';

// Mock the @skydrop/db module
vi.mock('@skydrop/db', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@skydrop/db')>();
  return {
    ...actual,
    prisma: mockPrisma,
    UserRole, // Re-export UserRole from @skydrop/types
  };
});

// Mock the ~/lib/auth module globally to provide getSession
vi.mock('~/lib/auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('~/lib/auth')>();
  return {
    ...actual,
    getSession: vi.fn().mockResolvedValue({ user: null }),
  };
});

// No beforeAll setup needed - mocks are configured inline

// Ensure that we clean up the JSDOM environment after each test.
afterEach(async () => {
  cleanup();

  // Clear dropzone collection cache to prevent test interference
  const { clearDropzoneCollectionCache } = await import('~/lib/data-loaders');
  clearDropzoneCollectionCache();

  // Clear all mock stores
  mockStores.dropzones.clear();
  mockStores.sessions.clear();
  mockStores.savedDropzones.clear();
  mockStores.users.clear();
  mockStores.reviews.clear();
  mockStores.weatherData.clear();
  mockStores.partnerApiKeys.clear();
  mockStores.dropzoneSubmissions.clear();
  mockStores.auditLogs.clear();
  mockStores.apiKeyUsageLogs.clear();
  mockStores.currencyRates.clear();
  // Reset mock ID counter
  mockIdCounter = 0;
  // Reset all mocks to prevent test interference
  vi.restoreAllMocks();
  // Reset fetch mock to default
  global.fetch = vi.fn();
  // Clear all mock call history
  vi.clearAllMocks();
});
