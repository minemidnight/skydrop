import { testClient } from 'hono/testing';
import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest';

import dropzoneRoutes from './dropzones';

// Mock the database
vi.mock('@skydrop/db', () => ({
  prisma: {
    dropzone: {
      groupBy: vi.fn(),
      findMany: vi.fn(),
      count: vi.fn(),
      findUnique: vi.fn(),
    },
    $transaction: vi.fn(),
  },
}));

// Mock the logger
vi.mock('../lib/logger', () => ({
  default: {
    error: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
    debug: vi.fn(),
  },
}));

const { prisma } = await import('@skydrop/db');

describe('Dropzone Routes', () => {
  const client = testClient(dropzoneRoutes) as any;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('GET /locations', () => {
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

    it('handles empty locations', async () => {
      (prisma.dropzone.groupBy as Mock).mockResolvedValue([]);

      const res = await client.locations.$get();
      const data = await res.json();

      expect(res.status).toBe(200);
      expect(data.data).toEqual({});
    });

    it('handles database errors', async () => {
      (prisma.dropzone.groupBy as Mock).mockRejectedValue(new Error('DB Error'));

      const res = await client.locations.$get();
      const data = await res.json();

      expect(res.status).toBe(500);
      expect(data.error).toBe('Failed to fetch locations.');
    });

    it('filters out null regions', async () => {
      const mockLocations = [
        { country: 'USA', region: 'California', _count: { id: 15 } },
        { country: 'USA', region: null, _count: { id: 3 } },
        { country: null, region: 'Ontario', _count: { id: 2 } },
      ];

      (prisma.dropzone.groupBy as Mock).mockResolvedValue(mockLocations);

      const res = await client.locations.$get();
      const data = await res.json();

      expect(data.data).toEqual({
        USA: [{ name: 'California', count: 15 }],
      });
    });
  });

  describe('GET /', () => {
    const mockDropzones = [
      {
        id: 'dz1',
        name: 'Skydive California',
        country: 'USA',
        region: 'California',
        city: 'Davis',
        priceTandem: 250,
        hasAff: true,
        isYearRound: true,
        indoorTunnel: false,
      },
      {
        id: 'dz2',
        name: 'Skydive Florida',
        country: 'USA',
        region: 'Florida',
        city: 'Clewiston',
        priceTandem: 200,
        hasAff: false,
        isYearRound: true,
        indoorTunnel: true,
      },
    ];

    beforeEach(() => {
      (prisma.$transaction as Mock).mockResolvedValue([mockDropzones, 2]);
    });

    it('returns dropzones with default pagination', async () => {
      const res = await client.index.$get();
      const data = await res.json();

      expect(res.status).toBe(200);
      expect(data.data).toEqual(mockDropzones);
      expect(data.meta).toEqual({
        total: 2,
        limit: 20,
        offset: 0,
        hasMore: false,
      });
    });

    it('applies country filter', async () => {
      const res = await client.index.$get({
        query: { country: 'USA' },
      });

      expect(res.status).toBe(200);
      expect(prisma.$transaction).toHaveBeenCalledWith([
        expect.objectContaining({
          where: {
            AND: [{ country: { equals: 'USA', mode: 'insensitive' } }],
          },
        }),
        expect.any(Object),
      ]);
    });

    it('applies region filter', async () => {
      const res = await client.index.$get({
        query: { region: 'California' },
      });

      expect(res.status).toBe(200);
      expect(prisma.$transaction).toHaveBeenCalledWith([
        expect.objectContaining({
          where: {
            AND: [{ region: { equals: 'California', mode: 'insensitive' } }],
          },
        }),
        expect.any(Object),
      ]);
    });

    it('applies search filter', async () => {
      const res = await client.index.$get({
        query: { search: 'California' },
      });

      expect(res.status).toBe(200);
      expect(prisma.$transaction).toHaveBeenCalledWith([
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
        }),
        expect.any(Object),
      ]);
    });

    it('applies price filter', async () => {
      const res = await client.index.$get({
        query: { maxPrice: '300' },
      });

      expect(res.status).toBe(200);
      expect(prisma.$transaction).toHaveBeenCalledWith([
        expect.objectContaining({
          where: {
            AND: [{ priceTandem: { lte: 300 } }],
          },
        }),
        expect.any(Object),
      ]);
    });

    it('applies AFF filter', async () => {
      const res = await client.index.$get({
        query: { hasAff: 'true' },
      });

      expect(res.status).toBe(200);
      expect(prisma.$transaction).toHaveBeenCalledWith([
        expect.objectContaining({
          where: {
            AND: [{ hasAff: true }],
          },
        }),
        expect.any(Object),
      ]);
    });

    it('applies year-round filter', async () => {
      const res = await client.index.$get({
        query: { isYearRound: 'false' },
      });

      expect(res.status).toBe(200);
      expect(prisma.$transaction).toHaveBeenCalledWith([
        expect.objectContaining({
          where: {
            AND: [{ isYearRound: false }],
          },
        }),
        expect.any(Object),
      ]);
    });

    it('applies indoor tunnel filter', async () => {
      const res = await client.index.$get({
        query: { indoorTunnel: 'true' },
      });

      expect(res.status).toBe(200);
      expect(prisma.$transaction).toHaveBeenCalledWith([
        expect.objectContaining({
          where: {
            AND: [{ indoorTunnel: true }],
          },
        }),
        expect.any(Object),
      ]);
    });

    it('applies multiple filters', async () => {
      const res = await client.index.$get({
        query: {
          country: 'USA',
          hasAff: 'true',
          maxPrice: '300',
          search: 'California',
        },
      });

      expect(res.status).toBe(200);
      expect(prisma.$transaction).toHaveBeenCalledWith([
        expect.objectContaining({
          where: {
            AND: [
              { country: { equals: 'USA', mode: 'insensitive' } },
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
              { priceTandem: { lte: 300 } },
              { hasAff: true },
            ],
          },
        }),
        expect.any(Object),
      ]);
    });

    it('handles custom pagination', async () => {
      const res = await client.index.$get({
        query: { limit: '10', offset: '20' },
      });

      expect(res.status).toBe(200);
      expect(prisma.$transaction).toHaveBeenCalledWith([
        expect.objectContaining({
          take: 10,
          skip: 20,
        }),
        expect.any(Object),
      ]);
    });

    it('validates pagination limits', async () => {
      const res = await client.index.$get({
        query: { limit: '2000' }, // Exceeds max of 1000
      });

      expect(res.status).toBe(400);
    });

    it('handles database errors', async () => {
      (prisma.$transaction as Mock).mockRejectedValue(new Error('DB Error'));

      const res = await client.index.$get();
      const data = await res.json();

      expect(res.status).toBe(500);
      expect(data.error).toBe('Failed to fetch dropzones from database.');
    });

    it('calculates hasMore correctly', async () => {
      (prisma.$transaction as Mock).mockResolvedValue([mockDropzones, 25]);

      const res = await client.index.$get({
        query: { limit: '10', offset: '0' },
      });
      const data = await res.json();

      expect(data.meta.hasMore).toBe(true);
    });
  });

  describe('GET /:id', () => {
    const mockDropzone = {
      id: 'dz1',
      name: 'Skydive California',
      country: 'USA',
      region: 'California',
      reviews: [
        {
          id: 'rev1',
          rating: 5,
          comment: 'Great experience!',
          user: { name: 'John Doe' },
          createdAt: new Date('2024-01-01'),
        },
      ],
    };

    it('returns dropzone with reviews', async () => {
      (prisma.dropzone.findUnique as Mock).mockResolvedValue(mockDropzone);

      const res = await client[':id'].$get({ param: { id: 'dz1' } });
      const data = await res.json();

      expect(res.status).toBe(200);
      expect(data.data).toEqual(mockDropzone);
      expect(prisma.dropzone.findUnique).toHaveBeenCalledWith({
        where: { id: 'dz1' },
        include: {
          reviews: {
            where: { isApproved: true },
            orderBy: { createdAt: 'desc' },
            include: {
              user: {
                select: {
                  name: true,
                },
              },
            },
          },
        },
      });
    });

    it('returns 404 for non-existent dropzone', async () => {
      (prisma.dropzone.findUnique as Mock).mockResolvedValue(null);

      const res = await client[':id'].$get({ param: { id: 'nonexistent' } });
      const data = await res.json();

      expect(res.status).toBe(404);
      expect(data.error).toBe('Dropzone not found');
    });

    it('handles database errors', async () => {
      (prisma.dropzone.findUnique as Mock).mockRejectedValue(
        new Error('DB Error')
      );

      const res = await client[':id'].$get({ param: { id: 'dz1' } });
      const data = await res.json();

      expect(res.status).toBe(500);
      expect(data.error).toBe('Failed to fetch dropzone with id: dz1');
    });

    it('only includes approved reviews', async () => {
      const dropzoneWithMixedReviews = {
        ...mockDropzone,
        reviews: [
          { id: 'rev1', isApproved: true, rating: 5 },
          { id: 'rev2', isApproved: false, rating: 3 },
        ],
      };

      (prisma.dropzone.findUnique as Mock).mockResolvedValue(
        dropzoneWithMixedReviews
      );

      const _res = await client[':id'].$get({ param: { id: 'dz1' } });

      expect(prisma.dropzone.findUnique).toHaveBeenCalledWith(
        expect.objectContaining({
          include: {
            reviews: {
              where: { isApproved: true },
              orderBy: { createdAt: 'desc' },
              include: {
                user: {
                  select: {
                    name: true,
                  },
                },
              },
            },
          },
        })
      );
    });
  });

  describe('Input Validation', () => {
    it('validates query parameters', async () => {
      const invalidRequests = [
        { limit: '-1' },
        { limit: '0' },
        { offset: '-5' },
        { maxPrice: '0' },
        { maxPrice: '-100' },
      ];

      for (const query of invalidRequests) {
        const res = await client.index.$get({ query });
        expect(res.status).toBe(400);
      }
    });

    it('coerces string numbers to integers', async () => {
      (prisma.$transaction as Mock).mockResolvedValue([[], 0]);

      const res = await client.index.$get({
        query: { limit: '15', offset: '30', maxPrice: '250' },
      });

      expect(res.status).toBe(200);
      expect(prisma.$transaction).toHaveBeenCalledWith([
        expect.objectContaining({
          take: 15,
          skip: 30,
          where: {
            AND: [{ priceTandem: { lte: 250 } }],
          },
        }),
        expect.any(Object),
      ]);
    });

    it('coerces boolean strings', async () => {
      (prisma.$transaction as Mock).mockResolvedValue([[], 0]);

      const res = await client.index.$get({
        query: { hasAff: 'true', isYearRound: 'false' },
      });

      expect(res.status).toBe(200);
      expect(prisma.$transaction).toHaveBeenCalledWith([
        expect.objectContaining({
          where: {
            AND: [{ hasAff: true }, { isYearRound: false }],
          },
        }),
        expect.any(Object),
      ]);
    });
  });

  describe('Performance and Edge Cases', () => {
    it('handles empty search results', async () => {
      (prisma.$transaction as Mock).mockResolvedValue([[], 0]);

      const res = await client.index.$get({
        query: { search: 'nonexistent' },
      });
      const data = await res.json();

      expect(res.status).toBe(200);
      expect(data.data).toEqual([]);
      expect(data.meta.total).toBe(0);
      expect(data.meta.hasMore).toBe(false);
    });

    it('handles special characters in search', async () => {
      (prisma.$transaction as Mock).mockResolvedValue([[], 0]);

      const res = await client.index.$get({
        query: { search: 'São Paulo & Co.' },
      });

      expect(res.status).toBe(200);
      expect(prisma.$transaction).toHaveBeenCalledWith([
        expect.objectContaining({
          where: {
            AND: [
              {
                OR: [
                  {
                    name: { contains: 'São Paulo & Co.', mode: 'insensitive' },
                  },
                  {
                    description: {
                      contains: 'São Paulo & Co.',
                      mode: 'insensitive',
                    },
                  },
                  {
                    city: { contains: 'São Paulo & Co.', mode: 'insensitive' },
                  },
                ],
              },
            ],
          },
        }),
        expect.any(Object),
      ]);
    });

    it('handles maximum limit', async () => {
      (prisma.$transaction as Mock).mockResolvedValue([[], 0]);

      const res = await client.index.$get({
        query: { limit: '1000' },
      });

      expect(res.status).toBe(200);
      expect(prisma.$transaction).toHaveBeenCalledWith([
        expect.objectContaining({
          take: 1000,
        }),
        expect.any(Object),
      ]);
    });
  });
});
