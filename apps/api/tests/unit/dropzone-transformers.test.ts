import type { Dropzone as DbDropzone, Prisma, Review as DbReview } from '@skydrop/db';
import { describe, expect, it } from 'vitest';

import {
  normalizeDropzone,
  normalizeDropzoneWithReviews,
} from '../../src/routes/dropzones/transformers';

const baseDropzone: DbDropzone = {
  id: 'dz_test_1',
  name: 'Transformer Test DZ',
  country: 'United States',
  region: 'California',
  city: 'Los Angeles',
  latitude: 34.0522,
  longitude: -118.2437,
  currency: 'USD',
  priceTandem: 259,
  priceAff: 399,
  website: 'https://transformer.example.com',
  phone: '+1-555-0100',
  email: 'info@transformer.example.com',
  description: 'A test dropzone used for transformer validation.',
  altitudeMeters: 3962,
  aircraft: {
    fleet: [
      { type: 'Twin Otter', capacity: 18 },
      { type: 'Caravan', capacity: 15 },
    ],
  } as Prisma.JsonValue,
  facilities: { gearRental: 'yes', indoorTunnel: false } as Prisma.JsonValue,
  isYearRound: true,
  indoorTunnel: false,
  hasAff: true,
  rating: 4.7,
  openingMonths: [3, 4, 5, 6, 7, 8] as Prisma.JsonValue,
  logoUrl: null,
  photos: [
    { url: 'https://transformer.example.com/photo.jpg', caption: 'Runway' },
  ] as Prisma.JsonValue,
  hasAccommodation: false,
  hasRestaurant: true,
  hasEquipmentRental: true,
  isClaimed: false,
  claimedBy: null,
  claimedAt: null,
  verifiedPrice: false,
  lastPriceUpdate: null,
  outboundClicks: 0,
  isFeatured: false,
  featuredUntil: null,
  createdAt: new Date('2024-01-01T10:00:00Z'),
  updatedAt: new Date('2024-01-02T10:00:00Z'),
};

describe('dropzone transformers', () => {
  it('normalizes core dropzone fields with derived pricing and facilities', () => {
    const normalized = normalizeDropzone(baseDropzone);

    expect(normalized.id).toBe(baseDropzone.id);
    expect(normalized.aircraft).toHaveLength(2);
    expect(normalized.aircraft?.[0]?.type).toBe('Twin Otter');
    expect(normalized.facilities?.gearRental).toBe(true);
    expect(normalized.pricing.tandem?.formatted).toBe('$259.00');
    expect(normalized.pricing.minimum?.amount).toBe(259);
    expect(normalized.pricing.maximum?.amount).toBe(399);
    expect(normalized.openingMonths?.seasons.summer).toBe(true);
    expect(normalized.createdAt).toBe('2024-01-01T10:00:00.000Z');
    expect(normalized.photos?.[0]?.url).toBe(
      'https://transformer.example.com/photo.jpg'
    );
  });

  it('normalizes reviews alongside dropzone data', () => {
    const dropzoneWithReviews: DbDropzone & {
      reviews: (DbReview & { user: { name: string | null } | null })[];
    } = {
      ...baseDropzone,
      reviews: [
        {
          id: 'rev_1',
          dropzoneId: baseDropzone.id,
          userId: 'user_1',
          rating: 5,
          title: 'Amazing experience',
          content: 'Great staff and planes.',
          createdAt: new Date('2024-02-01T12:00:00Z'),
          updatedAt: new Date('2024-02-01T12:00:00Z'),
          isApproved: true,
          isAnonymous: false,
          helpfulCount: 0,
          reportCount: 0,
          user: { name: 'Skydiver Test' },
        },
      ],
    };

    const normalized = normalizeDropzoneWithReviews(dropzoneWithReviews);

    expect(normalized.reviews).toHaveLength(1);
    expect(normalized.reviews[0]?.user?.name).toBe('Skydiver Test');
    expect(normalized.reviews[0]?.createdAt).toBe(
      '2024-02-01T12:00:00.000Z'
    );
    expect(normalized.pricing.aff?.amount).toBe(399);
  });
});
