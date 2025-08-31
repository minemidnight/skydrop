import { join } from 'path';

// Use the main Prisma client but with test database URL
const testDbUrl = `file:${join(__dirname, './test.db')}`;

let testPrisma: any = null;

export function getTestPrisma() {
  if (!testPrisma) {
    try {
      // Import the main Prisma client but configure it for test database
      const { PrismaClient } = require('@skydrop/db');
      testPrisma = new PrismaClient({
        datasourceUrl: testDbUrl,
      });
    } catch (error) {
      console.error('Test Prisma client not available:', error);
      throw error;
    }
  }
  return testPrisma;
}

// Export the prisma instance (initialized lazily)
export const prisma = getTestPrisma();

// Helper function to clean up test data
export async function cleanupTestData() {
  const client = getTestPrisma();

  try {
    // Clean up in reverse dependency order to avoid foreign key constraints
    await Promise.all([
      client.auditLog?.deleteMany().catch(() => {}),
      client.partnerApiKey?.deleteMany().catch(() => {}),
      client.currencyRate?.deleteMany().catch(() => {}),
      client.weatherData?.deleteMany().catch(() => {}),
      client.dropzoneSubmission?.deleteMany().catch(() => {}),
      client.review?.deleteMany().catch(() => {}),
      client.savedDropzone?.deleteMany().catch(() => {}),
      client.session?.deleteMany().catch(() => {}),
      client.magicLinkToken?.deleteMany().catch(() => {}),
      client.dropzone?.deleteMany().catch(() => {}),
      client.user?.deleteMany().catch(() => {}),
    ]);
  } catch (error) {
    console.warn('Cleanup failed, but continuing:', error);
  }
}
