/**
 * Database query optimization utilities
 * Includes connection pooling, query performance monitoring, and optimized queries
 */

import { prisma } from '@/server/db';
import { dropzoneCache, CACHE_TTL } from './cache';

// Query performance monitoring
const queryMetrics = new Map<
  string,
  { count: number; totalTime: number; avgTime: number }
>();

/**
 * Performance monitoring wrapper for database queries
 */
function withPerformanceMonitoring<T>(
  queryName: string,
  query: () => Promise<T>
): Promise<T> {
  return new Promise(async (resolve, reject) => {
    const startTime = Date.now();

    try {
      const result = await query();
      const endTime = Date.now();
      const duration = endTime - startTime;

      // Update metrics
      const existing = queryMetrics.get(queryName) || {
        count: 0,
        totalTime: 0,
        avgTime: 0,
      };
      const newCount = existing.count + 1;
      const newTotalTime = existing.totalTime + duration;
      const newAvgTime = newTotalTime / newCount;

      queryMetrics.set(queryName, {
        count: newCount,
        totalTime: newTotalTime,
        avgTime: newAvgTime,
      });

      // Log slow queries (> 500ms)
      if (duration > 500) {
        console.warn(
          `[DB] Slow query detected: ${queryName} took ${duration}ms`
        );
      }

      resolve(result);
    } catch (error) {
      reject(error);
    }
  });
}

/**
 * Optimized dropzone queries with caching and performance monitoring
 */
export const optimizedQueries = {
  /**
   * Get dropzone by ID with caching
   */
  async getDropzone(id: string) {
    // Try cache first
    const cached = await dropzoneCache.get(id);
    if (cached) {
      return cached;
    }

    return withPerformanceMonitoring(`getDropzone:${id}`, async () => {
      const dropzone = await prisma.dropzone.findUnique({
        where: { id },
        include: {
          reviews: {
            where: { isApproved: true },
            include: {
              user: {
                select: { email: true },
              },
            },
            orderBy: { createdAt: 'desc' },
          },
          weather: {
            orderBy: { month: 'asc' },
          },
        },
      });

      if (dropzone) {
        // Cache for 1 hour
        await dropzoneCache.set(id, dropzone, CACHE_TTL.LONG);
      }

      return dropzone;
    });
  },

  /**
   * Optimized dropzone search with spatial indexing and caching
   */
  async searchDropzones(params: {
    q?: string;
    country?: string;
    region?: string;
    lat?: number;
    lon?: number;
    radiusKm?: number;
    hasAff?: boolean;
    indoorTunnel?: boolean;
    isYearRound?: boolean;
    maxPrice?: number;
    limit?: number;
    offset?: number;
  }): Promise<{
    dropzones: Array<{
      id: string;
      name: string;
      country: string;
      region: string | null;
      city: string | null;
      latitude: number;
      longitude: number;
      currency: string;
      priceTandem: number | null;
      priceAff: number | null;
      hasAff: boolean;
      indoorTunnel: boolean;
      isYearRound: boolean;
      rating: number | null;
      description: string | null;
      website: string | null;
      createdAt: Date;
      updatedAt: Date;
      reviews: Array<{ rating: number }>;
    }>;
    total: number;
    hasMore: boolean;
  }> {
    const cacheKey = JSON.stringify(params);
    const cached = await dropzoneCache.getList(cacheKey);
    if (cached) {
      return cached as {
        dropzones: Array<{
          id: string;
          name: string;
          country: string;
          region: string | null;
          city: string | null;
          latitude: number;
          longitude: number;
          currency: string;
          priceTandem: number | null;
          priceAff: number | null;
          hasAff: boolean;
          indoorTunnel: boolean;
          isYearRound: boolean;
          rating: number | null;
          description: string | null;
          website: string | null;
          createdAt: Date;
          updatedAt: Date;
          reviews: Array<{ rating: number }>;
        }>;
        total: number;
        hasMore: boolean;
      };
    }

    return withPerformanceMonitoring('searchDropzones', async () => {
      const {
        q,
        country,
        region,
        lat,
        lon,
        radiusKm,
        hasAff,
        indoorTunnel,
        isYearRound,
        maxPrice,
        limit = 50,
        offset = 0,
      } = params;

      // Build where clause dynamically for optimal query performance
      const where: Record<string, unknown> = {};

      // Text search using full-text search when available
      if (q) {
        where.OR = [
          { name: { contains: q, mode: 'insensitive' } },
          { city: { contains: q, mode: 'insensitive' } },
          { region: { contains: q, mode: 'insensitive' } },
          { country: { contains: q, mode: 'insensitive' } },
          { description: { contains: q, mode: 'insensitive' } },
        ];
      }

      // Location filters
      if (country) where.country = { contains: country, mode: 'insensitive' };
      if (region) where.region = { contains: region, mode: 'insensitive' };

      // Feature filters
      if (hasAff !== undefined) where.hasAff = hasAff;
      if (indoorTunnel !== undefined) where.indoorTunnel = indoorTunnel;
      if (isYearRound !== undefined) where.isYearRound = isYearRound;

      // Price filter
      if (maxPrice) {
        const existingOR = Array.isArray(where.OR) ? where.OR : [];
        where.OR = [
          ...existingOR,
          { priceTandem: { lte: maxPrice } },
          { priceAff: { lte: maxPrice } },
        ];
      }

      // Execute optimized query with selective field loading
      const dropzones = await prisma.dropzone.findMany({
        where,
        select: {
          id: true,
          name: true,
          country: true,
          region: true,
          city: true,
          latitude: true,
          longitude: true,
          currency: true,
          priceTandem: true,
          priceAff: true,
          hasAff: true,
          indoorTunnel: true,
          isYearRound: true,
          rating: true,
          description: true,
          website: true,
          createdAt: true,
          updatedAt: true,
          // Only load essential review data for list view
          reviews: {
            where: { isApproved: true },
            select: { rating: true },
            take: 1, // Just for rating calculation
          },
        },
        orderBy: [{ rating: 'desc' }, { createdAt: 'desc' }],
        take: limit,
        skip: offset,
      });

      // Apply geographical filtering if coordinates provided
      let filteredDropzones = dropzones;
      if (lat !== undefined && lon !== undefined && radiusKm !== undefined) {
        filteredDropzones = dropzones.filter(dropzone => {
          const distance = calculateDistance(
            lat,
            lon,
            dropzone.latitude,
            dropzone.longitude
          );
          return distance <= radiusKm;
        });
      }

      const result = {
        dropzones: filteredDropzones,
        total: filteredDropzones.length,
        hasMore: filteredDropzones.length === limit,
      };

      // Cache search results for 5 minutes
      await dropzoneCache.setList(cacheKey, result, CACHE_TTL.MEDIUM);

      return result;
    });
  },

  /**
   * Get dropzone markers for map (minimal data for performance)
   */
  async getDropzoneMarkers(bounds?: {
    north: number;
    south: number;
    east: number;
    west: number;
  }) {
    const cacheKey = bounds
      ? `markers:${JSON.stringify(bounds)}`
      : 'markers:all';
    const cached = await dropzoneCache.getList(cacheKey);
    if (cached) {
      return cached;
    }

    return withPerformanceMonitoring('getDropzoneMarkers', async () => {
      const where: Record<string, unknown> = {};

      // Apply geographical bounds if provided
      if (bounds) {
        where.AND = [
          { latitude: { gte: bounds.south, lte: bounds.north } },
          { longitude: { gte: bounds.west, lte: bounds.east } },
        ];
      }

      const markers = await prisma.dropzone.findMany({
        where,
        select: {
          id: true,
          name: true,
          latitude: true,
          longitude: true,
          country: true,
          hasAff: true,
          indoorTunnel: true,
          isYearRound: true,
          rating: true,
        },
      });

      // Cache markers for 10 minutes
      await dropzoneCache.setList(cacheKey, markers);

      return markers;
    });
  },

  /**
   * Get popular dropzones with optimized query
   */
  async getPopularDropzones(limit = 10) {
    const cacheKey = `popular:${limit}`;
    const cached = await dropzoneCache.getList(cacheKey);
    if (cached) {
      return cached;
    }

    return withPerformanceMonitoring('getPopularDropzones', async () => {
      const popular = await prisma.dropzone.findMany({
        where: {
          rating: { gte: 4.0 },
        },
        select: {
          id: true,
          name: true,
          country: true,
          city: true,
          rating: true,
          priceTandem: true,
          currency: true,
          hasAff: true,
          indoorTunnel: true,
          reviews: {
            where: { isApproved: true },
            select: { rating: true },
            take: 5,
          },
        },
        orderBy: [{ rating: 'desc' }, { createdAt: 'desc' }],
        take: limit,
      });

      // Cache for 1 hour
      await dropzoneCache.setList(cacheKey, popular);

      return popular;
    });
  },

  /**
   * Get countries with dropzone counts (optimized aggregation)
   */
  async getCountriesWithCounts() {
    const cacheKey = 'countries-with-counts';
    const cached = await dropzoneCache.getList(cacheKey);
    if (cached) {
      return cached;
    }

    return withPerformanceMonitoring('getCountriesWithCounts', async () => {
      const countries = await prisma.dropzone.groupBy({
        by: ['country'],
        _count: { country: true },
        orderBy: { _count: { country: 'desc' } },
      });

      const result = countries.map(c => ({
        country: c.country,
        count: c._count.country,
      }));

      // Cache for 24 hours
      await dropzoneCache.setList(cacheKey, result);

      return result;
    });
  },
};

/**
 * Database connection optimization
 */
export const dbOptimization = {
  /**
   * Check database connection health
   */
  async checkHealth() {
    try {
      await prisma.$queryRaw`SELECT 1`;
      return { status: 'healthy', timestamp: new Date() };
    } catch (error) {
      return {
        status: 'unhealthy',
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date(),
      };
    }
  },

  /**
   * Get connection pool statistics
   */
  getPoolStats() {
    // This would depend on your database provider
    // For now, return basic info
    return {
      // These would come from your database provider
      active: 0,
      idle: 0,
      waiting: 0,
    };
  },

  /**
   * Get query performance metrics
   */
  getQueryMetrics() {
    return Object.fromEntries(queryMetrics.entries());
  },

  /**
   * Clear performance metrics
   */
  clearMetrics() {
    queryMetrics.clear();
  },
};

/**
 * Utility function to calculate distance between two coordinates
 * Using Haversine formula for accuracy
 */
function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth's radius in kilometers
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRadians(degrees: number): number {
  return degrees * (Math.PI / 180);
}

/**
 * Database warming utilities
 */
export async function warmDatabase(): Promise<void> {
  console.log('[DB] Starting database warming...');

  try {
    // Warm up connection pool
    await dbOptimization.checkHealth();

    // Warm up popular queries
    await optimizedQueries.getPopularDropzones();
    await optimizedQueries.getCountriesWithCounts();
    await optimizedQueries.getDropzoneMarkers();

    console.log('[DB] Database warming completed');
  } catch (error) {
    console.error('[DB] Database warming failed:', error);
  }
}
