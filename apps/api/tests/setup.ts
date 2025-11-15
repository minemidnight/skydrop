/**
 * Vitest setup file for API tests
 *
 * This file is executed before each test file and ensures that the Prisma client
 * is properly configured for the test environment.
 */

import { prisma } from '../../../packages/db/src/index';

// Export prisma so it's available globally in tests
(global as any).prisma = prisma;

// Ensure the Prisma client is connected and ready
beforeAll(async () => {
  try {
    // Test connection - use a simpler query that works with both PostgreSQL and SQLite
    await prisma.$connect();
    console.log('✅ Prisma client connected successfully');
  } catch (error) {
    console.error('❌ Failed to connect Prisma client:', error);
    throw error;
  }
});

afterAll(async () => {
  // Disconnect after all tests with proper cleanup
  try {
    await prisma.$disconnect();
  } catch (error) {
    // Ignore disconnect errors to prevent hanging
    console.warn('Warning: Error during Prisma disconnect:', error);
  }
});
