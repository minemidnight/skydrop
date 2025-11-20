/**
 * Test helper functions for creating and managing test data
 */

import { prisma } from '@skydrop/db';
import { nanoid } from 'nanoid';
import { TEST_DROPZONES } from '../fixtures/test-data';
import { UserRole } from '@skydrop/types';

/**
 * Create a test user with specified role
 */
export async function createTestUser(role: UserRole = UserRole.USER) {
  const userId = nanoid();
  const email = `test-${role.toLowerCase()}-${Date.now()}-${nanoid(6)}@example.com`;

  return await prisma.user.create({
    data: {
      id: userId,
      email,
      role,
    },
  });
}

/**
 * Create a test dropzone
 */
export async function createTestDropzone(overrides: Partial<typeof TEST_DROPZONES.california> = {}) {
  const baseData = TEST_DROPZONES.california;

  return await prisma.dropzone.create({
    data: {
      ...baseData,
      ...overrides,
      name: overrides.name || `${baseData.name}-${nanoid(6)}`,
    },
  });
}

/**
 * Create a test session for a user
 */
export async function createTestSession(userId: string, expiresInDays: number = 30) {
  const sessionId = nanoid();
  const expiresAt = new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000);

  return await prisma.session.create({
    data: {
      id: sessionId,
      userId,
      expiresAt,
    },
  });
}

/**
 * Create a test review
 */
export async function createTestReview(
  userId: string,
  dropzoneId: string,
  overrides: { rating?: number; title?: string; content?: string; isApproved?: boolean } = {}
) {
  return await prisma.review.create({
    data: {
      userId,
      dropzoneId,
      rating: overrides.rating || 5,
      title: overrides.title || 'Great experience!',
      content: overrides.content || 'Had an amazing time at this dropzone.',
      isApproved: overrides.isApproved ?? false,
    },
  });
}

/**
 * Create weather data for a dropzone
 */
export async function createTestWeatherData(dropzoneId: string, month: number, data: any = {}) {
  return await prisma.weatherData.create({
    data: {
      dropzoneId,
      month,
      avgTempCelsius: data.avgTempCelsius || 24, // ~75°F
      avgWindSpeedKmh: data.avgWindSpeedKmh || 16, // ~10mph
      rainyDaysPct: data.rainyDaysPct || 20,
      jumpableDaysPct: data.jumpableDaysPct || 80,
      cloudCoverPct: data.cloudCoverPct || 30,
      data: data.data || {},
      lastUpdated: data.lastUpdated || new Date(),
    },
  });
}

/**
 * Create currency rate
 */
export async function createTestCurrencyRate(
  fromCode: string,
  toCode: string,
  rate: number,
  timestamp: Date = new Date()
) {
  return await prisma.currencyRate.create({
    data: {
      fromCode,
      toCode,
      rate,
      timestamp,
    },
  });
}

/**
 * Create a saved dropzone for a user
 */
export async function createTestSavedDropzone(userId: string, dropzoneId: string) {
  return await prisma.savedDropzone.create({
    data: {
      userId,
      dropzoneId,
    },
  });
}

/**
 * Create a magic link token
 */
export async function createTestMagicLinkToken(
  userId: string,
  tokenHash: string,
  expiresAt: Date = new Date(Date.now() + 15 * 60 * 1000)
) {
  return await prisma.magicLinkToken.create({
    data: {
      userId,
      tokenHash,
      expiresAt,
    },
  });
}

/**
 * Create a test dropzone submission
 */
export async function createTestSubmission(
  userId: string,
  overrides: any = {}
) {
  return await prisma.dropzoneSubmission.create({
    data: {
      submitterUserId: userId,
      payload: overrides.payload || {
        name: overrides.name || 'Test Dropzone',
        city: overrides.city || 'Test City',
        region: overrides.region || 'Test Region',
        country: overrides.country || 'United States',
        latitude: overrides.latitude || 40.0,
        longitude: overrides.longitude || -100.0,
        email: overrides.email || 'test@example.com',
        phone: overrides.phone || '+1-555-0100',
      },
      status: overrides.status || 'PENDING',
      submitterName: overrides.submitterName || 'Test User',
      submitterEmail: overrides.submitterEmail || 'submitter@example.com',
      submitterIp: overrides.submitterIp || '127.0.0.1',
    },
  });
}

/**
 * Clean up test data for a specific user
 */
export async function cleanupTestUser(userId: string) {
  // Delete in correct order to respect foreign key constraints
  await prisma.savedDropzone.deleteMany({ where: { userId } });
  await prisma.review.deleteMany({ where: { userId } });
  await prisma.magicLinkToken.deleteMany({ where: { userId } });
  await prisma.dropzoneSubmission.deleteMany({ where: { submitterUserId: userId } });
  await prisma.auditLog.deleteMany({ where: { userId } });
  await prisma.session.deleteMany({ where: { userId } });
  await prisma.user.delete({ where: { id: userId } });
}

/**
 * Clean up test dropzone
 */
export async function cleanupTestDropzone(dropzoneId: string) {
  // Delete in correct order to respect foreign key constraints
  await prisma.savedDropzone.deleteMany({ where: { dropzoneId } });
  await prisma.review.deleteMany({ where: { dropzoneId } });
  await prisma.weatherData.deleteMany({ where: { dropzoneId } });
  await prisma.dropzone.delete({ where: { id: dropzoneId } });
}

/**
 * Clean up all test data
 */
export async function cleanupAllTestData() {
  // Delete in correct order to respect foreign key constraints
  await prisma.savedDropzone.deleteMany({});
  await prisma.review.deleteMany({});
  await prisma.weatherData.deleteMany({});
  await prisma.currencyRate.deleteMany({});
  await prisma.magicLinkToken.deleteMany({});
  await prisma.dropzoneSubmission.deleteMany({});
  await prisma.dropzoneSubmissionEvent.deleteMany({});
  await prisma.auditLog.deleteMany({});
  await prisma.session.deleteMany({});
  await prisma.apiKey.deleteMany({});
  await prisma.dropzone.deleteMany({});
  await prisma.user.deleteMany({});
}

/**
 * Setup test context with user and dropzone
 */
export async function setupTestContext(role: UserRole = UserRole.USER) {
  const user = await createTestUser(role);
  const dropzone = await createTestDropzone();
  const session = await createTestSession(user.id);

  return { user, dropzone, session };
}

/**
 * Teardown test context
 */
export async function teardownTestContext(userId: string, dropzoneId: string) {
  try {
    await cleanupTestUser(userId);
  } catch (error) {
    // User might already be deleted
  }

  try {
    await cleanupTestDropzone(dropzoneId);
  } catch (error) {
    // Dropzone might already be deleted
  }
}
