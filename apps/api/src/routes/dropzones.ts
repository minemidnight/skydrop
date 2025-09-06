import { createRoute, z, OpenAPIHono } from '@hono/zod-openapi';
import { Prisma, prisma } from '@skydrop/db';
import { Context } from 'hono';

import {
  BaseRoute,
  buildBooleanFilters,
  buildSearchWhere,
  dropzoneQuerySchema,
  findManyWithPagination,
  findUniqueOrThrow,
  idParamSchema,
} from '../lib';

const DropzoneResponseSchema = z.object({
  id: z.string(),
  name: z.string(),
  country: z.string(),
  region: z.string().nullable(),
  city: z.string().nullable(),
  latitude: z.number(),
  longitude: z.number(),
  currency: z.string(),
  priceTandem: z.number().int().nullable(),
  priceAff: z.number().int().nullable(),
  website: z.url().nullable(),
  phone: z.string().nullable(),
  email: z.email().nullable(),
  description: z.string().nullable(),
  altitudeMeters: z.number().int().nullable(),
  aircraft: z.any().nullable(),
  facilities: z.any().nullable(),
  isYearRound: z.boolean(),
  indoorTunnel: z.boolean(),
  hasAff: z.boolean(),
  rating: z.number().nullable(),
  openingMonths: z.any().nullable(),
  logoUrl: z.url().nullable(),
  photos: z.any().nullable(),
  hasAccommodation: z.boolean(),
  hasRestaurant: z.boolean(),
  hasEquipmentRental: z.boolean(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

const listDropzonesRoute = createRoute({
  method: 'get',
  path: '/',
  summary: 'List Dropzones',
  description:
    'Retrieve a paginated list of dropzones with advanced filtering capabilities.',
  tags: ['Dropzones'],
  request: {
    query: dropzoneQuerySchema,
  },
  responses: {
    200: {
      description: 'A list of dropzones matching the criteria.',
      content: {
        'application/json': {
          schema: z.object({
            data: z.array(DropzoneResponseSchema),
            meta: z.object({
              total: z.number().int(),
              limit: z.number().int(),
              offset: z.number().int(),
              hasMore: z.boolean(),
            }),
          }),
        },
      },
    },
  },
});

const getDropzoneByIdRoute = createRoute({
  method: 'get',
  path: '/{id}',
  summary: 'Get a Single Dropzone',
  description:
    'Retrieve detailed information for a single dropzone by its ID, including approved reviews.',
  tags: ['Dropzones'],
  request: {
    params: idParamSchema,
  },
  responses: {
    200: {
      description: 'The requested dropzone details.',
      content: {
        'application/json': {
          schema: z.object({
            data: DropzoneResponseSchema.extend({
              reviews: z.array(z.any()), // Simplified for now
            }),
          }),
        },
      },
    },
    404: {
      description: 'Dropzone not found.',
    },
  },
});

const getLocationsRoute = createRoute({
  method: 'get',
  path: '/locations',
  summary: 'Get Dropzone Locations',
  description:
    'Retrieve a structured list of all countries and regions where dropzones are located, along with their counts.',
  tags: ['Dropzones'],
  responses: {
    200: {
      description: 'A map of countries to their regions and dropzone counts.',
      content: {
        'application/json': {
          schema: z.object({
            data: z.record(
              z.string(),
              z.array(z.object({ name: z.string(), count: z.number().int() }))
            ),
          }),
        },
      },
    },
  },
});

class DropzoneRoutes extends BaseRoute<OpenAPIHono> {
  constructor() {
    super('', OpenAPIHono);
  }

  protected setupRoutes(): void {
    (this.app as any).openapi(getLocationsRoute, this.getLocations.bind(this));
    (this.app as any).openapi(listDropzonesRoute, this.getDropzones.bind(this));
    (this.app as any).openapi(
      getDropzoneByIdRoute,
      this.getDropzone.bind(this)
    );
  }

  private async getLocations(c: Context) {
    const locations = await prisma.dropzone.groupBy({
      by: ['country', 'region'],
      _count: { id: true },
      where: { region: { not: null } },
      orderBy: [{ country: 'asc' }, { region: 'asc' }],
    });

    const structuredLocations = locations.reduce(
      (
        acc: Record<string, { name: string; count: number }[]>,
        loc: { country: string; region: string | null; _count: { id: number } }
      ) => {
        if (!loc.country || !loc.region) return acc;
        acc[loc.country] ??= [];
        acc[loc.country]!.push({ name: loc.region, count: loc._count.id });
        return acc;
      },
      {}
    );

    return this.sendSuccess(c, structuredLocations);
  }

  private async getDropzones(c: Context) {
    const query = c.req.query();
    const country = query.country;
    const region = query.region;
    const q = query.q;
    const limit = query.limit ? parseInt(query.limit) : 20;
    const offset = query.offset ? parseInt(query.offset) : 0;
    const maxPrice = query.maxPrice ? parseInt(query.maxPrice) : undefined;
    const hasAff = query.hasAff ? query.hasAff === 'true' : undefined;
    const isYearRound = query.isYearRound
      ? query.isYearRound === 'true'
      : undefined;
    const indoorTunnel = query.indoorTunnel
      ? query.indoorTunnel === 'true'
      : undefined;

    const conditions: Prisma.DropzoneWhereInput[] = [];

    if (country) {
      conditions.push({
        country: { equals: country, mode: Prisma.QueryMode.insensitive },
      });
    }
    if (region) {
      conditions.push({
        region: { equals: region, mode: Prisma.QueryMode.insensitive },
      });
    }
    if (q) {
      conditions.push(buildSearchWhere(['name', 'description', 'city'], q));
    }
    if (maxPrice) {
      conditions.push({ priceTandem: { lte: maxPrice } });
    }

    const booleanFilters = buildBooleanFilters({
      hasAff,
      isYearRound,
      indoorTunnel,
    });
    Object.entries(booleanFilters).forEach(([key, value]) => {
      conditions.push({ [key]: value } as Prisma.DropzoneWhereInput);
    });

    const where: Prisma.DropzoneWhereInput =
      conditions.length > 0 ? { AND: conditions } : {};

    const { data: dropzones, total } = await findManyWithPagination(
      prisma.dropzone,
      { where, orderBy: { name: 'asc' } },
      limit,
      offset
    );

    return this.sendSuccess(c, dropzones, { total, limit, offset });
  }

  private async getDropzone(c: Context) {
    const { id } = c.req.param();

    const dropzone = await findUniqueOrThrow(
      prisma.dropzone,
      { id },
      {
        include: {
          reviews: {
            where: { isApproved: true },
            orderBy: { createdAt: 'desc' },
            include: { user: { select: { name: true } } },
          },
        },
      },
      'Dropzone not found'
    );

    return this.sendSuccess(c, dropzone);
  }
}

export default new DropzoneRoutes().getApp();
