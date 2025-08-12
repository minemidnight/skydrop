import '@testing-library/jest-dom/vitest';
import { vi } from 'vitest';

// Mock Prisma client for unit tests only
// Integration tests should use real database
const isIntegrationTest =
  process.env.VITEST_POOL_ID?.includes('integration') ||
  process.argv.some(arg => arg.includes('integration'));

if (!isIntegrationTest) {
  vi.mock('@/server/db', () => ({
    prisma: {
      currencyRate: {
        findFirst: vi.fn(),
        findUnique: vi.fn(),
        upsert: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
        deleteMany: vi.fn(),
        findMany: vi.fn(),
      },
      apiKey: {
        findUnique: vi.fn(),
        update: vi.fn(),
        upsert: vi.fn(),
        create: vi.fn(),
        delete: vi.fn(),
        deleteMany: vi.fn(),
        findMany: vi.fn(),
      },
      dropzoneSubmission: {
        findMany: vi.fn(),
        findUnique: vi.fn(),
        update: vi.fn(),
        create: vi.fn(),
        delete: vi.fn(),
        deleteMany: vi.fn(),
      },
      review: {
        findMany: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
        create: vi.fn(),
        deleteMany: vi.fn(),
        findUnique: vi.fn(),
      },
      dropzone: {
        findMany: vi.fn(),
        findUnique: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
        deleteMany: vi.fn(),
      },
      user: {
        findMany: vi.fn(),
        findUnique: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
        deleteMany: vi.fn(),
      },
      weatherData: {
        findMany: vi.fn(),
        findUnique: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
        deleteMany: vi.fn(),
        findFirst: vi.fn(),
      },
      session: {
        findMany: vi.fn(),
        findUnique: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
        deleteMany: vi.fn(),
      },
      savedDropzone: {
        findMany: vi.fn(),
        findUnique: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
        deleteMany: vi.fn(),
        upsert: vi.fn(),
      },
      $transaction: vi.fn(),
    },
  }));
}
