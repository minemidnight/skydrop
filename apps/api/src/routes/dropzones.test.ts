import { prisma } from '@skydrop/db';
import { testClient } from 'hono/testing';
import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest';

// Mock the database BEFORE importing
vi.mock('@skydrop/db', () => ({
  prisma: {
    dropzone: {
      groupBy: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      findUnique: vi.fn(),
    },
  },
}));

import dropzoneRoutes from './dropzones';

const baseDropzone = {
  country: 'US',
  region: 'California',
  city: 'Tracy',
  latitude: 37.736,
  longitude: -121.42,
  currency: 'usd',
  priceTandem: null,
  priceAff: null,
  website: null,
  phone: null,
  email: null,
  description: null,
  altitudeMeters: null,
  aircraft: null,
  facilities: null,
  isYearRound: false,
  indoorTunnel: false,
  hasAff: false,
  rating: null,
  openingMonths: null,
  logoUrl: null,
  photos: null,
  hasAccommodation: false,
  hasRestaurant: false,
  hasEquipmentRental: false,
  createdAt: new Date('2024-01-01T00:00:00.000Z'),
  updatedAt: new Date('2024-01-02T00:00:00.000Z'),
} as const;

describe('Dropzone Routes', () => {
  const client = testClient(dropzoneRoutes) as any;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('GET /api/dropzones/locations', () => {
    it('returns structured locations data', async () => {
      const mockLocations = [
        { country: 'USA', region: 'California', _count: { id: 15 } },
        { country: 'USA', region: 'Florida', _count: { id: 8 } },
        { country: 'Canada', region: 'Ontario', _count: { id: 5 } },
      ];
      (prisma.dropzone.groupBy as Mock).mockResolvedValue(mockLocations);

      const res = await client.locations.$get();
      const data = await res.json();

      expect(res.status).toBe(200);
      expect(data.data).toEqual({
        USA: [
          { name: 'California', count: 15 },
          { name: 'Florida', count: 8 },
        ],
        Canada: [{ name: 'Ontario', count: 5 }],
      });
    });
  });

  describe('GET /api/dropzones', () => {
    const mockDropzones = [
      { id: 'dz1', name: 'Skydive California', ...baseDropzone },
      { id: 'dz2', name: 'Skydive Florida', ...baseDropzone },
    ];

    beforeEach(() => {
      (prisma.dropzone.findMany as unknown as Mock) = vi
        .fn()
        .mockResolvedValue(mockDropzones);
      (prisma.dropzone.count as Mock) = vi.fn().mockResolvedValue(2);
    });

    it('applies search filter using "q" parameter', async () => {
      await client.index.$get({
        query: { q: 'California' },
      });

      expect(prisma.dropzone.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            AND: [
              {
                OR: [
                  { name: { contains: 'California', mode: 'insensitive' } },
                  {
                    description: {
                      contains: 'California',
                      mode: 'insensitive',
                    },
                  },
                  { city: { contains: 'California', mode: 'insensitive' } },
                ],
              },
            ],
          },
        })
      );
    });
  });

  describe('GET /api/dropzones/:id', () => {
    it('returns a single dropzone with reviews', async () => {
      const mockDropzone = {
        ...baseDropzone,
        id: 'dz1',
        name: 'Skydive California',
        reviews: [],
      };
      (prisma.dropzone.findUnique as Mock).mockResolvedValue(mockDropzone);

      const res = await client[':id'].$get({ param: { id: 'dz1' } });
      const data = await res.json();

      expect(res.status).toBe(200);
      expect(data.data).toEqual({
        id: 'dz1',
        name: 'Skydive California',
        country: 'US',
        region: 'California',
        city: 'Tracy',
        latitude: 37.736,
        longitude: -121.42,
        currency: 'usd',
        priceTandem: null,
        priceAff: null,
        pricing: {
          currency: 'usd',
          tandem: null,
          aff: null,
          minimum: null,
          maximum: null,
        },
        website: null,
        phone: null,
        email: null,
        description: null,
        altitudeMeters: null,
        aircraft: null,
        facilities: null,
        isYearRound: false,
        indoorTunnel: false,
        hasAff: false,
        rating: null,
        openingMonths: null,
        logoUrl: null,
        photos: null,
        hasAccommodation: false,
        hasRestaurant: false,
        hasEquipmentRental: false,
        createdAt: mockDropzone.createdAt.toISOString(),
        updatedAt: mockDropzone.updatedAt.toISOString(),
        reviews: [],
      });
    });
  });
});
