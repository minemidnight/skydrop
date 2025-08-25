import { zValidator } from '@hono/zod-validator';
import { Prisma } from '@prisma/client';
import { prisma } from '@skydrop/db';
import { Hono } from 'hono';
import { z } from 'zod';

import logger from '../lib/logger';

const dropzoneRoutes = new Hono();

// GET /api/dropzones/locations - Get a structured list of all countries and regions
dropzoneRoutes.get('/locations', async c => {
  try {
    const locations = await prisma.dropzone.groupBy({
      by: ['country', 'region'],
      _count: {
        id: true,
      },
      where: {
        region: {
          not: null,
        },
      },
      orderBy: [
        {
          country: 'asc',
        },
        {
          region: 'asc',
        },
      ],
    });

    // Structure the data for easier consumption by the frontend
    const structuredLocations = locations.reduce(
      (acc, loc) => {
        if (!loc.country || !loc.region) return acc;
        acc[loc.country] ??= [];
        acc[loc.country].push({
          name: loc.region,
          count: loc._count.id,
        });
        return acc;
      },
      {} as Record<string, { name: string; count: number }[]>
    );

    return c.json({ data: structuredLocations });
  } catch (error) {
    logger.error({ err: error }, 'Failed to fetch locations');
    return c.json({ error: 'Failed to fetch locations.' }, 500);
  }
});

// Expanded validation schema for advanced filtering
const dropzoneQuerySchema = z.object({
  country: z.string().optional(),
  region: z.string().optional(),
  search: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(1000).optional().default(20),
  offset: z.coerce.number().int().min(0).optional().default(0),
  maxPrice: z.coerce.number().int().positive().optional(),
  hasAff: z.coerce.boolean().optional(),
  isYearRound: z.coerce.boolean().optional(),
  indoorTunnel: z.coerce.boolean().optional(),
});

// GET /api/dropzones - List dropzones with advanced filtering
dropzoneRoutes.get('/', zValidator('query', dropzoneQuerySchema), async c => {
  const {
    country,
    region,
    search,
    limit,
    offset,
    maxPrice,
    hasAff,
    isYearRound,
    indoorTunnel,
  } = c.req.valid('query');

  const where: Prisma.DropzoneWhereInput = { AND: [] };

  if (country) {
    (where.AND as Prisma.DropzoneWhereInput[]).push({
      country: { equals: country, mode: 'insensitive' },
    });
  }
  if (region) {
    (where.AND as Prisma.DropzoneWhereInput[]).push({
      region: { equals: region, mode: 'insensitive' },
    });
  }
  if (search) {
    (where.AND as Prisma.DropzoneWhereInput[]).push({
      OR: [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { city: { contains: search, mode: 'insensitive' } },
      ],
    });
  }
  if (maxPrice) {
    (where.AND as Prisma.DropzoneWhereInput[]).push({
      priceTandem: { lte: maxPrice },
    });
  }
  if (hasAff !== undefined) {
    (where.AND as Prisma.DropzoneWhereInput[]).push({ hasAff });
  }
  if (isYearRound !== undefined) {
    (where.AND as Prisma.DropzoneWhereInput[]).push({
      isYearRound,
    });
  }
  if (indoorTunnel !== undefined) {
    (where.AND as Prisma.DropzoneWhereInput[]).push({
      indoorTunnel,
    });
  }

  try {
    const [dropzones, total] = await prisma.$transaction([
      prisma.dropzone.findMany({
        where,
        take: limit,
        skip: offset,
        orderBy: { name: 'asc' },
      }),
      prisma.dropzone.count({ where }),
    ]);

    return c.json({
      data: dropzones,
      meta: {
        total,
        limit,
        offset,
        hasMore: offset + dropzones.length < total,
      },
    });
  } catch (error) {
    logger.error({ err: error }, 'Failed to fetch dropzones');
    return c.json({ error: 'Failed to fetch dropzones from database.' }, 500);
  }
});

// GET /api/dropzones/:id - Get single dropzone with approved reviews
dropzoneRoutes.get('/:id', async c => {
  const id = c.req.param('id');

  try {
    const dropzone = await prisma.dropzone.findUnique({
      where: { id },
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

    if (!dropzone) {
      return c.json({ error: 'Dropzone not found' }, 404);
    }

    return c.json({ data: dropzone });
  } catch (error) {
    logger.error({ err: error, dropzoneId: id }, 'Failed to fetch dropzone');
    return c.json({ error: `Failed to fetch dropzone with id: ${id}` }, 500);
  }
});

export default dropzoneRoutes;
