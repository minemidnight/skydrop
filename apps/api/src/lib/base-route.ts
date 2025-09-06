import { OpenAPIHono } from '@hono/zod-openapi';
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
export abstract class BaseRoute<T extends Hono | OpenAPIHono = Hono> {
  protected app: T;
  protected routePrefix: string;

  constructor(routePrefix = '', AppClass: new () => T = Hono as any) {
    this.app = new AppClass();
    this.routePrefix = routePrefix;
    this.setupRoutes();
  }

  /**
   * Override this method to define routes
   */
  protected abstract setupRoutes(): void;

  /**
   * Get the configured app
   */
  public getApp(): T {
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
    (this.app as any)[method](path, this.wrapHandler(handler));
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
    schema: z.ZodType<T>,
    data: unknown
  ): Promise<
    { success: true; data: T } | { success: false; response: Response }
  > {
    const result = validateWithSchema(schema, data);

    if (!result.success) {
      return {
        success: false,
        response: validationErrorResponse(
          c,
          (result as { success: false; error: z.ZodError }).error
        ),
      };
    }

    return { success: true, data: (result as { success: true; data: T }).data };
  }

  /**
   * Parse and validate query parameters
   */
  protected async validateQuery<T>(
    c: Context,
    schema: z.ZodType<T>
  ): Promise<
    { success: true; data: T } | { success: false; response: Response }
  > {
    const query = Object.fromEntries(
      new URLSearchParams(c.req.url.split('?')[1] ?? '')
    );
    return this.validateRequest(c, schema, query);
  }

  /**
   * Parse and validate request body
   */
  protected async validateBody<T>(
    c: Context,
    schema: z.ZodType<T>
  ): Promise<
    { success: true; data: T } | { success: false; response: Response }
  > {
    const body = await c.req.json();
    return this.validateRequest(c, schema, body);
  }

  /**
   * Parse and validate URL parameters
   */
  protected async validateParams<T>(
    c: Context,
    schema: z.ZodType<T>
  ): Promise<
    { success: true; data: T } | { success: false; response: Response }
  > {
    const params = c.req.param();
    return this.validateRequest(c, schema, params);
  }

  /**
   * Send success response
   */
  protected sendSuccess<T>(
    c: Context,
    data: T,
    metaOrStatus?: { total: number; limit: number; offset: number } | number,
    status?: number
  ) {
    // Handle overload: sendSuccess(data, status) or sendSuccess(data, meta, status)
    if (typeof metaOrStatus === 'number') {
      return successResponse(c, data, undefined, metaOrStatus as any);
    }

    const paginationMeta = metaOrStatus
      ? createPaginationMeta(
          metaOrStatus.total,
          metaOrStatus.limit,
          metaOrStatus.offset
        )
      : undefined;

    return successResponse(c, data, paginationMeta, status as any);
  }

  /**
   * Send error response
   */
  protected sendError(c: Context, error: string | Error, status: number = 500) {
    return errorResponse(c, error, status as any);
  }

  /**
   * Send not found response
   */
  protected sendNotFound(c: Context, resource = 'Resource') {
    return errorResponse(c, `${resource} not found`, 404, false);
  }
}
