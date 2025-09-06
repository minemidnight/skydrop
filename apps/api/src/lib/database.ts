import { Prisma , prisma } from '@skydrop/db';
import { logger } from '@skydrop/shared';

/**
 * Generic paginated query helper
 */
export async function findManyWithPagination<T = unknown>(
  model: {
    findMany: (args: any) => Promise<T[]>;
    count: (args: { where?: any }) => Promise<number>;
  },
  options: {
    where?: any;
    orderBy?: any;
    include?: any;
    select?: any;
  },
  limit: number,
  offset: number
) {
  const [data, total] = await Promise.all([
    model.findMany({
      ...options,
      take: limit,
      skip: offset,
    }),
    model.count({ where: options.where }),
  ]);

  return { data, total };
}

/**
 * Generic find unique helper with error handling
 */
export async function findUniqueOrThrow<T>(
  model: {
    findUnique: (args: {
      where: any;
      include?: any;
      select?: any;
    }) => Promise<T | null>;
  },
  where: any,
  options?: {
    include?: any;
    select?: any;
  },
  errorMessage = 'Resource not found'
): Promise<T> {
  const result = await model.findUnique({
    where,
    ...options,
  });

  if (!result) {
    throw new Error(errorMessage);
  }

  return result;
}

/**
 * Generic create helper with logging
 */
export async function createWithLogging<T extends { id: string | number }>(
  model: {
    create: (args: { data: any; include?: any; select?: any }) => Promise<T>;
  },
  data: any,
  options?: {
    include?: any;
    select?: any;
  },
  logMessage?: string
): Promise<T> {
  try {
    const result = await model.create({
      data,
      ...options,
    });

    if (logMessage) {
      logger.info({ id: result.id }, `Created resource: ${logMessage}`);
    }

    return result;
  } catch (error) {
    logger.error({ error, data }, 'Failed to create resource');
    throw error;
  }
}

/**
 * Generic update helper with logging
 */
export async function updateWithLogging<T>(
  model: any,
  where: any,
  data: any,
  options?: {
    include?: any;
    select?: any;
  },
  logMessage?: string
): Promise<T> {
  try {
    const result = await model.update({
      where,
      data,
      ...options,
    });

    if (logMessage) {
      logger.info({ id: result.id }, `Updated resource: ${logMessage}`);
    }

    return result;
  } catch (error) {
    logger.error({ error, where, data }, 'Failed to update resource');
    throw error;
  }
}

/**
 * Generic delete helper with logging
 */
export async function deleteWithLogging(
  model: any,
  where: any,
  logMessage?: string
): Promise<void> {
  try {
    await model.delete({ where });

    if (logMessage) {
      logger.info({ where }, `Deleted resource: ${logMessage}`);
    }
  } catch (error) {
    logger.error({ error, where }, 'Failed to delete resource');
    throw error;
  }
}

/**
 * Transaction wrapper for multiple operations
 */
export async function withTransaction<T>(
  operations: (tx: Prisma.TransactionClient) => Promise<T>
): Promise<T> {
  return await prisma.$transaction(operations);
}

/**
 * Build where clause for case-insensitive text search
 */
export function buildSearchWhere(searchFields: string[], query: string): any {
  if (!query) return {};

  return {
    OR: searchFields.map(field => ({
      [field]: {
        contains: query,
        mode: 'insensitive' as const,
      },
    })),
  };
}

/**
 * Build where clause for boolean filters
 */
export function buildBooleanFilters(
  filters: Record<string, boolean | undefined>
) {
  const where: Record<string, boolean> = {};

  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined) {
      where[key] = value;
    }
  });

  return where;
}
