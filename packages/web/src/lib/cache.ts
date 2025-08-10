/**
 * Comprehensive caching utilities for performance optimization
 * Supports multiple caching strategies: memory, Redis, and file-based caching
 */

// Conditional import for Redis to avoid build errors when not installed
let Redis: unknown = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  Redis = require('ioredis').Redis;
} catch {
  console.log('[Cache] Redis not available, using memory cache only');
}

// Cache configuration
const CACHE_TTL = {
  SHORT: 60, // 1 minute
  MEDIUM: 300, // 5 minutes
  LONG: 3600, // 1 hour
  VERY_LONG: 86400, // 24 hours
  WEEKLY: 604800, // 1 week
} as const;

// Memory cache for frequently accessed data
const memoryCache = new Map<string, { data: unknown; expires: number }>();

// Redis client (will be initialized if Redis is available)
let redisClient: unknown = null;

/**
 * Initialize Redis client if available
 */
export function initializeCache(): void {
  if (process.env.REDIS_URL && Redis) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      redisClient = new (Redis as any)(process.env.REDIS_URL, {
        retryDelayOnFailover: 100,
        enableReadyCheck: false,
        maxRetriesPerRequest: 1,
        lazyConnect: true,
      });

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (redisClient as any).on('connect', () => {
        console.log('[Cache] Redis connected successfully');
      });

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (redisClient as any).on('error', (error: Error) => {
        console.error('[Cache] Redis connection error:', error);
        redisClient = null; // Fallback to memory cache
      });
    } catch (error) {
      console.error('[Cache] Failed to initialize Redis:', error);
      redisClient = null;
    }
  }
}

/**
 * Cache key generator with consistent naming
 */
export function generateCacheKey(
  namespace: string,
  ...parts: (string | number)[]
): string {
  return `skydrop:${namespace}:${parts.join(':')}`;
}

/**
 * Generic cache get function with fallback strategy
 */
export async function getCache<T>(key: string): Promise<T | null> {
  // Try memory cache first
  const memoryEntry = memoryCache.get(key);
  if (memoryEntry && memoryEntry.expires > Date.now()) {
    return memoryEntry.data as T;
  }

  // Try Redis cache
  if (redisClient) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const cached = await (redisClient as any).get(key);
      if (cached) {
        const data = JSON.parse(cached) as T;
        // Store in memory cache for faster access
        memoryCache.set(key, {
          data,
          expires: Date.now() + CACHE_TTL.SHORT * 1000,
        });
        return data;
      }
    } catch (error) {
      console.error('[Cache] Redis get error:', error);
    }
  }

  return null;
}

/**
 * Generic cache set function with multiple storage layers
 */
export async function setCache<T>(
  key: string,
  data: T,
  ttl: number = CACHE_TTL.MEDIUM
): Promise<void> {
  // Store in memory cache
  memoryCache.set(key, {
    data,
    expires: Date.now() + Math.min(ttl, CACHE_TTL.MEDIUM) * 1000,
  });

  // Store in Redis cache
  if (redisClient) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (redisClient as any).setex(key, ttl, JSON.stringify(data));
    } catch (error) {
      console.error('[Cache] Redis set error:', error);
    }
  }
}

/**
 * Delete cache entry from all layers
 */
export async function deleteCache(key: string): Promise<void> {
  // Remove from memory cache
  memoryCache.delete(key);

  // Remove from Redis cache
  if (redisClient) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (redisClient as any).del(key);
    } catch (error) {
      console.error('[Cache] Redis delete error:', error);
    }
  }
}

/**
 * Cache function wrapper with automatic key generation
 */
export function cacheFunction<T extends unknown[], R>(
  namespace: string,
  ttl: number = CACHE_TTL.MEDIUM,
  keyGenerator?: (...args: T) => string
) {
  return function (
    target: unknown,
    propertyName: string,
    descriptor: PropertyDescriptor
  ) {
    const method = descriptor.value;

    descriptor.value = async function (...args: T): Promise<R> {
      const keyParts = keyGenerator
        ? keyGenerator(...args)
        : args.map(String).join(':');
      const cacheKey = generateCacheKey(namespace, propertyName, keyParts);

      // Try to get from cache
      const cached = await getCache<R>(cacheKey);
      if (cached !== null) {
        return cached;
      }

      // Execute original method
      const result = await method.apply(this, args);

      // Store in cache
      if (result !== null && result !== undefined) {
        await setCache(cacheKey, result, ttl);
      }

      return result;
    };
  };
}

/**
 * High-level caching functions for common use cases
 */

// Dropzone caching
export const dropzoneCache = {
  async get(id: string) {
    return getCache(generateCacheKey('dropzone', id));
  },

  async set(id: string, data: unknown, ttl = CACHE_TTL.LONG) {
    return setCache(generateCacheKey('dropzone', id), data, ttl);
  },

  async delete(id: string) {
    return deleteCache(generateCacheKey('dropzone', id));
  },

  async getList(filters: string) {
    return getCache(generateCacheKey('dropzone', 'list', filters));
  },

  async setList(filters: string, data: unknown, ttl = CACHE_TTL.MEDIUM) {
    return setCache(generateCacheKey('dropzone', 'list', filters), data, ttl);
  },
};

// Currency rates caching
export const currencyCache = {
  async getRates() {
    return getCache<Record<string, number>>(
      generateCacheKey('currency', 'rates')
    );
  },

  async setRates(data: Record<string, number>, ttl = CACHE_TTL.VERY_LONG) {
    return setCache(generateCacheKey('currency', 'rates'), data, ttl);
  },

  async getConversion(from: string, to: string) {
    return getCache<number>(generateCacheKey('currency', 'convert', from, to));
  },

  async setConversion(
    from: string,
    to: string,
    rate: number,
    ttl = CACHE_TTL.VERY_LONG
  ) {
    return setCache(
      generateCacheKey('currency', 'convert', from, to),
      rate,
      ttl
    );
  },
};

// Weather caching
export const weatherCache = {
  async get(dropzoneId: string) {
    return getCache(generateCacheKey('weather', dropzoneId));
  },

  async set(dropzoneId: string, data: unknown, ttl = CACHE_TTL.VERY_LONG) {
    return setCache(generateCacheKey('weather', dropzoneId), data, ttl);
  },
};

// Search results caching
export const searchCache = {
  async get(query: string, filters: Record<string, unknown>) {
    const filterKey = JSON.stringify(filters);
    return getCache(generateCacheKey('search', query, filterKey));
  },

  async set(
    query: string,
    filters: Record<string, unknown>,
    data: unknown,
    ttl = CACHE_TTL.SHORT
  ) {
    const filterKey = JSON.stringify(filters);
    return setCache(generateCacheKey('search', query, filterKey), data, ttl);
  },
};

/**
 * Cache warming utilities
 */
export async function warmCache(): Promise<void> {
  console.log('[Cache] Starting cache warming...');

  try {
    // Warm up currency rates
    const { fetchExchangeRates } = await import('./currency');
    const rates = await fetchExchangeRates();
    await currencyCache.setRates(rates);

    // Warm up popular dropzones
    const { prisma } = await import('@/server/db');
    const popularDropzones = await prisma.dropzone.findMany({
      take: 50,
      orderBy: { rating: 'desc' },
      include: {
        reviews: {
          where: { isApproved: true },
          take: 5,
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    for (const dropzone of popularDropzones) {
      await dropzoneCache.set(dropzone.id, dropzone);
    }

    console.log('[Cache] Cache warming completed');
  } catch (error) {
    console.error('[Cache] Cache warming failed:', error);
  }
}

/**
 * Cache cleanup utilities
 */
export async function cleanupCache(): Promise<void> {
  // Clean memory cache
  const now = Date.now();
  for (const [key, entry] of memoryCache.entries()) {
    if (entry.expires < now) {
      memoryCache.delete(key);
    }
  }

  // Redis cleanup is handled by TTL automatically
  console.log('[Cache] Memory cache cleaned up');
}

/**
 * Cache statistics
 */
export function getCacheStats() {
  return {
    memoryCache: {
      size: memoryCache.size,
      entries: Array.from(memoryCache.keys()),
    },
    redis: {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      connected: (redisClient as any)?.status === 'ready',
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      status: (redisClient as any)?.status || 'disconnected',
    },
  };
}

/**
 * Response caching utilities for API routes
 */
export function withCache<T>(
  handler: (req: Request) => Promise<T>,
  options: {
    ttl?: number;
    keyGenerator?: (req: Request) => string;
    namespace?: string;
  } = {}
) {
  return async function (req: Request): Promise<Response> {
    const { ttl = CACHE_TTL.MEDIUM, keyGenerator, namespace = 'api' } = options;

    // Generate cache key
    let cacheKey: string;
    if (keyGenerator) {
      cacheKey = generateCacheKey(namespace, keyGenerator(req));
    } else {
      const url = new URL(req.url);
      cacheKey = generateCacheKey(
        namespace,
        req.method,
        url.pathname,
        url.search
      );
    }

    // Try to get cached response
    const cached = await getCache<{ data: T; headers: Record<string, string> }>(
      cacheKey
    );
    if (cached) {
      return new Response(JSON.stringify(cached.data), {
        headers: {
          'Content-Type': 'application/json',
          'X-Cache': 'HIT',
          ...cached.headers,
        },
      });
    }

    // Execute handler
    const data = await handler(req);

    // Cache the response
    const responseData = { data, headers: {} };
    await setCache(cacheKey, responseData, ttl);

    return new Response(JSON.stringify(data), {
      headers: {
        'Content-Type': 'application/json',
        'X-Cache': 'MISS',
        'Cache-Control': `public, max-age=${ttl}`,
      },
    });
  };
}

// Initialize cache on module load
if (typeof window === 'undefined') {
  initializeCache();
}

export { CACHE_TTL };
