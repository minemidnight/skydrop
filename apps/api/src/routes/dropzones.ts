import { Prisma } from '@prisma/client';
import { prisma } from '@skydrop/db';
import { Context } from 'hono';

import {
  BaseRoute,
  dropzoneQuerySchema,
  idParamSchema,
  buildSearchWhere,
  buildBooleanFilters,
  findManyWithPagination,
  findUniqueOrThrow,
} from '../lib';

class DropzoneRoutes extends BaseRoute {
  protected setupRoutes(): void {
    // GET /api/dropzones/locations - Get a structured list of all countries and regions
    this.addRoute('get', '/locations', this.getLocations.bind(this));

    // GET /api/dropzones - List dropzones with advanced filtering
    this.addRoute('get', '/', this.getDropzones.bind(this));

    // GET /api/dropzones/:id - Get single dropzone with approved reviews
    this.addRoute('get', '/:id', this.getDropzone.bind(this));
  }

  private async getLocations(c: Context) {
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
        const countryKey = loc.country;
        acc[countryKey] ??= [];
        acc[countryKey]!.push({
          name: loc.region,
          count: loc._count.id,
        });
        return acc;
      },
      {} as Record<string, { name: string; count: number }[]>
    );

    return this.sendSuccess(c, structuredLocations);
  }

  private async getDropzones(c: Context) {
    // Validate query parameters
    const queryValidation = await this.validateQuery(c, dropzoneQuerySchema);
    if (!queryValidation.success) {
      return queryValidation.response;
    }

    const {
      country,
      region,
      q,
      limit,
      offset,
      maxPrice,
      hasAff,
      isYearRound,
      indoorTunnel,
    } = queryValidation.data;

    // Build where clause
    const whereConditions: Prisma.DropzoneWhereInput[] = [];

    // Location filters
    if (country) {
      whereConditions.push({
        country: { equals: country },
      });
    }
    if (region) {
      whereConditions.push({
        region: { equals: region },
      });
    }

    // Search filter
    if (q) {
      whereConditions.push(
        buildSearchWhere(['name', 'description', 'city'], q)
      );
    }

    // Price filter
    if (maxPrice) {
      whereConditions.push({
        priceTandem: { lte: maxPrice },
      });
    }

    // Boolean filters
    const booleanFilters = buildBooleanFilters({
      hasAff,
      isYearRound,
      indoorTunnel,
    });

    if (Object.keys(booleanFilters).length > 0) {
      whereConditions.push(booleanFilters);
    }

    // Create where clause
    const where: Prisma.DropzoneWhereInput =
      whereConditions.length > 0 ? { AND: whereConditions } : {};

    const { data: dropzones, total } = await findManyWithPagination(
      prisma.dropzone,
      { where, orderBy: { name: 'asc' } },
      limit,
      offset
    );

    return this.sendSuccess(c, dropzones, undefined, { total, limit, offset });
  }

  private async getDropzone(c: Context) {
    // Validate parameters
    const paramValidation = await this.validateParams(c, idParamSchema);
    if (!paramValidation.success) {
      return paramValidation.response;
    }

    const { id } = paramValidation.data;

    const dropzone = await findUniqueOrThrow(
      prisma.dropzone,
      { id },
      {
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
      },
      'Dropzone not found'
    );

    return this.sendSuccess(c, dropzone);
  }
}

export default new DropzoneRoutes().getApp();
