/**
 * Test Database Utility
 *
 * This module provides a singleton instance of the Prisma client configured
 * for the ephemeral test database. The DATABASE_URL is set globally by
 * the `globalSetup.ts` script before any tests are run.
 */
import { PrismaClient } from '@skydrop/db';

// For tests, we need to use SQLite instead of PostgreSQL
// Create a new Prisma client specifically for tests with SQLite
export const prisma = new PrismaClient({
  datasourceUrl: process.env.DATABASE_URL || 'file:./test.db',
});

/**
 * Cleans up all data from the test database tables.
 * Executed after each test suite to ensure test isolation.
 */
export async function cleanupTestData() {
  // The order of deletion is critical to avoid foreign key constraint violations.
  const tableNames = [
    'ApiKey',
    'ApiKeyRateLimit',
    'ApiKeyUsageLog',
    'AuditLog',
    'CurrencyRate',
    'Dropzone',
    'DropzoneListing',
    'DropzoneSubmissionEvent',
    'DropzoneSubmission',
    'EmailSubscriber',
    'Key',
    'ListingAnalytics',
    'MagicLinkToken',
    'PartnerApiKey',
    'Payment',
    'Review',
    'SavedDropzone',
    'Session',
    'Subscription',
    'User',
    'WeatherData',
  ];

  for (const tableName of tableNames) {
    try {
      // Using raw SQL for simplicity and to bypass any model-level hooks.
      await prisma.$executeRawUnsafe(`DELETE FROM "${tableName}";`);
    } catch {
      // Ignore errors for tables that might not exist in all test setups
      // or if they are already empty.
    }
  }
}
