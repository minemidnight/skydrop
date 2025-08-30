import { Hono, Context } from 'hono';
import { z } from 'zod';

// Type for route handler context - using Context directly
import {
  successResponse,
  errorResponse,
  validationErrorResponse,
  createPaginationMeta,
} from './response';
import { validateWithSchema } from './validation';

/**
 * Base route class with common patterns
 */
export abstract class BaseRoute {
  protected app: Hono;
  protected routePrefix: string;

  constructor(routePrefix = '') {
    this.app = new Hono();
    this.routePrefix = routePrefix;
    this.setupRoutes();
  }

  /**
   * Override this method to define routes
   */
  protected abstract setupRoutes(): void;

  /**
   * Get the configured Hono app
   */
  public getApp(): Hono {
    return this.app;
  }

  /**
   * Helper to add route with error handling
   */
  protected addRoute(
    method: 'get' | 'post' | 'put' | 'delete',
    path: string,
    handler: (c: Context) => Promise<Response>
  ) {
    this.app[method](path, this.wrapHandler(handler));
  }

  /**
   * Wrap handler with error handling and logging
   */
  private wrapHandler(handler: (c: Context) => Promise<Response>) {
    return async (c: Context) => {
      try {
        return await handler(c);
      } catch (error) {
        console.error(`Route error: ${c.req.method} ${c.req.url}`, {
          error: error instanceof Error ? error.message : error,
          method: c.req.method,
          url: c.req.url,
          userAgent: c.req.header('User-Agent'),
        });

        if (error instanceof Error) {
          return errorResponse(c, error.message);
        }

        return errorResponse(c, 'An unexpected error occurred');
      }
    };
  }

  /**
   * Validate request data with schema
   */
  protected async validateRequest<T>(
    c: Context,
    schema: z.ZodSchema<T>,
    data: unknown
  ): Promise<{ success: true; data: T } | { success: false; response: Response }> {
    const result = validateWithSchema(schema, data);

    if (!result.success) {
      return {
        success: false,
        response: validationErrorResponse(c, result.error),
      };
    }

    return { success: true, data: result.data };
  }

  /**
   * Parse and validate query parameters
   */
  protected async validateQuery<T>(
    c: Context,
    schema: z.ZodSchema<T>
  ): Promise<{ success: true; data: T } | { success: false; response: Response }> {
    const query = Object.fromEntries(new URLSearchParams(c.req.url.split('?')[1] || ''));
    return this.validateRequest(c, schema, query);
  }

  /**
   * Parse and validate request body
   */
  protected async validateBody<T>(
    c: Context,
    schema: z.ZodSchema<T>
  ): Promise<{ success: true; data: T } | { success: false; response: Response }> {
    const body = await c.req.json();
    return this.validateRequest(c, schema, body);
  }

  /**
   * Parse and validate URL parameters
   */
  protected async validateParams<T>(
    c: Context,
    schema: z.ZodSchema<T>
  ): Promise<{ success: true; data: T } | { success: false; response: Response }> {
    const params = c.req.param();
    return this.validateRequest(c, schema, params);
  }

  /**
   * Send success response
   */
  protected sendSuccess<T>(
    c: Context,
    data: T,
    status = 200,
    meta?: { total: number; limit: number; offset: number }
  ) {
    const paginationMeta = meta
      ? createPaginationMeta(meta.total, meta.limit, meta.offset)
      : undefined;

    return successResponse(c, data, paginationMeta, status);
  }

  /**
   * Send error response
   */
  protected sendError(c: Context, error: string | Error, status = 500) {
    return errorResponse(c, error, status);
  }

  /**
   * Send not found response
   */
  protected sendNotFound(c: Context, resource = 'Resource') {
    return errorResponse(c, `${resource} not found`, 404, false);
  }
}
