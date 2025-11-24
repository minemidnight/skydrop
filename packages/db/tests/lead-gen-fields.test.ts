import { describe, it, expect, beforeEach } from 'vitest';
import { prisma } from '../src/index.js';

describe('Lead Gen Fields', () => {
  beforeEach(async () => {
    // Clean up test data
    await prisma.dropzone.deleteMany({
      where: { id: { startsWith: 'test_' } },
    });
  });

  it('should create dropzone with default lead gen fields', async () => {
    const dropzone = await prisma.dropzone.create({
      data: {
        id: 'test_leadgen_1',
        name: 'Test Dropzone',
        country: 'US',
        region: 'California',
        city: 'Los Angeles',
        latitude: 34.0522,
        longitude: -118.2437,
        currency: 'USD',
      },
    });

    expect(dropzone.isClaimed).toBe(false);
    expect(dropzone.claimedBy).toBeNull();
    expect(dropzone.claimedAt).toBeNull();
    expect(dropzone.verifiedPrice).toBe(false);
    expect(dropzone.lastPriceUpdate).toBeNull();
    expect(dropzone.outboundClicks).toBe(0);
    expect(dropzone.isFeatured).toBe(false);
    expect(dropzone.featuredUntil).toBeNull();
  });

  it('should increment outbound clicks', async () => {
    const dropzone = await prisma.dropzone.create({
      data: {
        id: 'test_leadgen_2',
        name: 'Test Dropzone 2',
        country: 'US',
        latitude: 34.0522,
        longitude: -118.2437,
        currency: 'USD',
      },
    });

    // Increment clicks
    const updated = await prisma.dropzone.update({
      where: { id: dropzone.id },
      data: {
        outboundClicks: {
          increment: 1,
        },
      },
    });

    expect(updated.outboundClicks).toBe(1);

    // Increment again
    const updated2 = await prisma.dropzone.update({
      where: { id: dropzone.id },
      data: {
        outboundClicks: {
          increment: 1,
        },
      },
    });

    expect(updated2.outboundClicks).toBe(2);
  });

  it('should claim a dropzone', async () => {
    const dropzone = await prisma.dropzone.create({
      data: {
        id: 'test_leadgen_3',
        name: 'Test Dropzone 3',
        country: 'US',
        latitude: 34.0522,
        longitude: -118.2437,
        currency: 'USD',
      },
    });

    const userId = 'user_123';
    const claimedAt = new Date();

    const claimed = await prisma.dropzone.update({
      where: { id: dropzone.id },
      data: {
        isClaimed: true,
        claimedBy: userId,
        claimedAt,
      },
    });

    expect(claimed.isClaimed).toBe(true);
    expect(claimed.claimedBy).toBe(userId);
    expect(claimed.claimedAt).toEqual(claimedAt);
  });

  it('should set featured listing with expiration', async () => {
    const dropzone = await prisma.dropzone.create({
      data: {
        id: 'test_leadgen_4',
        name: 'Test Dropzone 4',
        country: 'US',
        latitude: 34.0522,
        longitude: -118.2437,
        currency: 'USD',
      },
    });

    const featuredUntil = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days

    const featured = await prisma.dropzone.update({
      where: { id: dropzone.id },
      data: {
        isFeatured: true,
        featuredUntil,
      },
    });

    expect(featured.isFeatured).toBe(true);
    expect(featured.featuredUntil).toEqual(featuredUntil);
  });

  it('should verify pricing', async () => {
    const dropzone = await prisma.dropzone.create({
      data: {
        id: 'test_leadgen_5',
        name: 'Test Dropzone 5',
        country: 'US',
        latitude: 34.0522,
        longitude: -118.2437,
        currency: 'USD',
        priceTandem: 299,
      },
    });

    const now = new Date();

    const verified = await prisma.dropzone.update({
      where: { id: dropzone.id },
      data: {
        verifiedPrice: true,
        lastPriceUpdate: now,
      },
    });

    expect(verified.verifiedPrice).toBe(true);
    expect(verified.lastPriceUpdate).toEqual(now);
  });
});
