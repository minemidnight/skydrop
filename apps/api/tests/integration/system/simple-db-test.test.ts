import { prisma } from '@skydrop/db';
import { generateId } from '@skydrop/utils';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';

describe('Simple Database Test', () => {
  let testUser: any;
  let testDropzone: any;

  beforeEach(async () => {
    // Create test user
    testUser = await prisma.user.create({
      data: {
        id: generateId(15),
        email: `test-${Date.now()}@example.com`,
        name: 'Test User',
        role: 'USER',
      },
    });

    // Create test dropzone
    testDropzone = await prisma.dropzone.create({
      data: {
        name: 'Test Dropzone',
        country: 'US',
        latitude: 40.7128,
        longitude: -74.006,
        priceTandem: 250,
        currency: 'USD',
      },
    });
  });

  afterEach(async () => {
    // Clean up in proper order (child records first, then parent records)
    try {
      if (testUser?.id) {
        await prisma.review.deleteMany({ where: { userId: testUser.id } });
      }
      await prisma.weatherData.deleteMany({ where: { dropzoneId: testDropzone?.id } });
      await prisma.currencyRate.deleteMany({});
      await prisma.partnerApiKey.deleteMany({});
      if (testDropzone?.id) {
        await prisma.dropzone.deleteMany({ where: { id: testDropzone.id } });
      }
      if (testUser?.id) {
        await prisma.user.deleteMany({ where: { id: testUser.id } });
      }
    } catch (error) {
      // Ignore cleanup errors
    }
  });

  it('should create and retrieve a user', async () => {
    expect(testUser).toBeDefined();
    expect(testUser.email).toContain('test-');
    expect(testUser.name).toBe('Test User');
    expect(testUser.role).toBe('USER');

    const retrievedUser = await prisma.user.findUnique({
      where: { id: testUser.id },
    });

    expect(retrievedUser).toBeDefined();
    expect(retrievedUser?.email).toBe(testUser.email);
  });

  it('should create and retrieve a dropzone', async () => {
    expect(testDropzone).toBeDefined();
    expect(testDropzone.name).toBe('Test Dropzone');
    expect(testDropzone.country).toBe('US');
    expect(testDropzone.priceTandem).toBe(250);

    const retrievedDropzone = await prisma.dropzone.findUnique({
      where: { id: testDropzone.id },
    });

    expect(retrievedDropzone).toBeDefined();
    expect(retrievedDropzone?.name).toBe('Test Dropzone');
  });

  it('should create a currency rate', async () => {
    const rate = await prisma.currencyRate.create({
      data: {
        fromCode: 'EUR',
        toCode: 'USD',
        rate: 1.08,
        timestamp: new Date(),
      },
    });

    expect(rate).toBeDefined();
    expect(rate.fromCode).toBe('EUR');
    expect(rate.toCode).toBe('USD');
    expect(rate.rate).toBe(1.08);
  });

  it('should create a partner API key', async () => {
    const apiKey = await prisma.partnerApiKey.create({
      data: {
        partnerId: 'test-partner-123',
        name: 'Test API Key',
        keyHash: 'test-hash-value',
      },
    });

    expect(apiKey).toBeDefined();
    expect(apiKey.partnerId).toBe('test-partner-123');
    expect(apiKey.name).toBe('Test API Key');
    expect(apiKey.keyHash).toBe('test-hash-value');
    expect(apiKey.isActive).toBe(true);
  });

  it('should create a review', async () => {
    const review = await prisma.review.create({
      data: {
        dropzoneId: testDropzone.id,
        userId: testUser.id,
        rating: 5,
        content: 'Great dropzone!',
      },
    });

    expect(review).toBeDefined();
    expect(review.rating).toBe(5);
    expect(review.content).toBe('Great dropzone!');
    expect(review.isApproved).toBe(false); // Default value
  });

  it('should enforce unique review constraint', async () => {
    // Create first review
    await prisma.review.create({
      data: {
        dropzoneId: testDropzone.id,
        userId: testUser.id,
        rating: 4,
        content: 'First review',
      },
    });

    // Try to create duplicate review - should fail
    await expect(
      prisma.review.create({
        data: {
          dropzoneId: testDropzone.id,
          userId: testUser.id,
          rating: 5,
          content: 'Duplicate review',
        },
      })
    ).rejects.toThrow();
  });

  it('should create weather data', async () => {
    const weatherData = await prisma.weatherData.create({
      data: {
        dropzoneId: testDropzone.id,
        month: 6,
        avgTempCelsius: 25.5,
        avgWindSpeedKmh: 15.2,
        rainyDaysPct: 30.0,
        jumpableDaysPct: 85.0,
        data: JSON.stringify({ source: 'test' }),
        lastUpdated: new Date(),
      },
    });

    expect(weatherData).toBeDefined();
    expect(weatherData.month).toBe(6);
    expect(weatherData.avgTempCelsius).toBe(25.5);
    expect(weatherData.jumpableDaysPct).toBe(85.0);
  });
});
