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
      { id: 'dz1', name: 'Skydive California' },
      { id: 'dz2', name: 'Skydive Florida' },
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
        id: 'dz1',
        name: 'Skydive California',
        reviews: [],
      };
      (prisma.dropzone.findUnique as Mock).mockResolvedValue(mockDropzone);

      const res = await client[':id'].$get({ param: { id: 'dz1' } });
      const data = await res.json();

      expect(res.status).toBe(200);
      expect(data.data).toEqual(mockDropzone);
    });
  });
});
