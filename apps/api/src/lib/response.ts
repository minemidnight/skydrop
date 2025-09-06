import { logger } from '@skydrop/shared';
import { Context } from 'hono';
import { ContentfulStatusCode } from 'hono/utils/http-status';
import { z } from 'zod';

export interface ApiResponse<T = unknown> {
  data?: T;
  error?: string;
  meta?: {
    total?: number;
    limit?: number;
    offset?: number;
    hasMore?: boolean;
  };
}

export interface PaginationMeta {
  total: number;
  limit: number;
  offset: number;
  hasMore: boolean;
}

/**
 * Standardized success response formatter
 */
export function successResponse<T>(
  c: Context,
  data: T,
  meta?: PaginationMeta,
  status: ContentfulStatusCode = 200
) {
  const response: ApiResponse<T> = { data };

  if (meta) {
    response.meta = meta;
  }

  return c.json(response, status);
}

/**
 * Standardized error response formatter
 */
export function errorResponse(
  c: Context,
  error: string | Error,
  status: ContentfulStatusCode = 500,
  logError = true
) {
  const errorMessage = error instanceof Error ? error.message : error;

  if (logError) {
    logger.error({ status, error: errorMessage }, 'API Error');
  }

  return c.json({ error: errorMessage }, status);
}

/**
 * Not found response helper
 */
export function notFoundResponse(c: Context, resource = 'Resource') {
  return errorResponse(c, `${resource} not found`, 404, false);
}

/**
 * Validation error response helper
 */
export function validationErrorResponse(c: Context, errors: z.ZodError) {
  const errorMessage = errors.issues
    .map(issue => `${issue.path.join('.')}: ${issue.message}`)
    .join(', ');
  return errorResponse(c, `Validation failed: ${errorMessage}`, 400, false);
}

/**
 * Create pagination metadata from query results
 */
export function createPaginationMeta(
  total: number,
  limit: number,
  offset: number
): PaginationMeta {
  return {
    total,
    limit,
    offset,
    hasMore: offset + limit < total,
  };
}
