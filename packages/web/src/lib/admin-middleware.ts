/**
 * Admin middleware utilities
 * Handles admin authentication and authorization
 */

import React from 'react';
import { NextRequest } from 'next/server';
import { headers } from 'next/headers';
import { UserRole, AuditAction } from '@prisma/client';
import { getCurrentUser, requireRole, logFailedAuditEvent } from './rbac';

/**
 * Basic auth middleware for legacy admin routes
 * @deprecated Use RBAC middleware instead
 */
export async function requireBasicAuth(
  request?: NextRequest
): Promise<boolean> {
  try {
    const headersList = request ? request.headers : await headers();
    const auth = headersList.get('authorization') || '';
    const expected = process.env.ADMIN_PASSWORD || '';

    if (!auth.startsWith('Basic ')) {
      return false;
    }

    const creds = Buffer.from(auth.slice(6), 'base64').toString('utf8');
    const [, password] = creds.split(':');

    return password === expected && expected.length > 0;
  } catch (error) {
    console.error('[AdminMiddleware] Basic auth check failed:', error);
    return false;
  }
}

/**
 * Get admin auth response for unauthorized access
 */
export function getUnauthorizedResponse(
  message = 'Admin access required'
): Response {
  return new Response(
    `<!DOCTYPE html>
<html>
<head>
  <title>Unauthorized</title>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; margin: 0; background: #f5f5f5; }
    .container { max-width: 400px; margin: 100px auto; padding: 40px; background: white; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
    h1 { color: #dc2626; margin: 0 0 16px 0; }
    p { color: #666; margin: 0 0 20px 0; }
    .btn { display: inline-block; padding: 8px 16px; background: #2563eb; color: white; text-decoration: none; border-radius: 4px; }
    .btn:hover { background: #1d4ed8; }
  </style>
</head>
<body>
  <div class="container">
    <h1>🔒 Unauthorized</h1>
    <p>${message}</p>
    <a href="/" class="btn">← Back to Home</a>
  </div>
</body>
</html>`,
    {
      status: 401,
      headers: {
        'Content-Type': 'text/html',
        'WWW-Authenticate': 'Basic realm="Admin Area"',
      },
    }
  );
}

/**
 * Middleware wrapper for admin routes with role requirement
 */
export function withAdminAuth(
  handler: (
    req: NextRequest,
    context?: { user: Awaited<ReturnType<typeof getCurrentUser>> }
  ) => Promise<Response>,
  minimumRole: UserRole = UserRole.ADMIN,
  fallbackToBasicAuth = true
) {
  return async function (req: NextRequest): Promise<Response> {
    try {
      // Try RBAC first
      const user = await requireRole(minimumRole);

      return handler(req, { user });
    } catch (rbacError) {
      // Log failed RBAC attempt
      await logFailedAuditEvent(
        AuditAction.LOGIN_FAILED,
        'Admin',
        rbacError instanceof Error ? rbacError.message : 'RBAC auth failed',
        undefined,
        {
          path: req.nextUrl.pathname,
          method: req.method,
          minimumRole,
        }
      );

      // Fallback to basic auth if configured
      if (fallbackToBasicAuth) {
        const basicAuthValid = await requireBasicAuth(req);

        if (basicAuthValid) {
          // Basic auth succeeded - create a temporary admin context
          return handler(req, {
            user: {
              id: 'basic-auth-admin',
              email: 'admin@system',
              role: UserRole.ADMIN,
              isActive: true,
              permissions: [],
            },
          });
        }
      }

      return getUnauthorizedResponse(
        rbacError instanceof Error ? rbacError.message : 'Admin access required'
      );
    }
  };
}

/**
 * API route wrapper with admin authentication
 */
export function createAdminApiHandler(
  handlers: {
    GET?: (
      req: NextRequest,
      context: { user: NonNullable<Awaited<ReturnType<typeof getCurrentUser>>> }
    ) => Promise<Response>;
    POST?: (
      req: NextRequest,
      context: { user: NonNullable<Awaited<ReturnType<typeof getCurrentUser>>> }
    ) => Promise<Response>;
    PUT?: (
      req: NextRequest,
      context: { user: NonNullable<Awaited<ReturnType<typeof getCurrentUser>>> }
    ) => Promise<Response>;
    DELETE?: (
      req: NextRequest,
      context: { user: NonNullable<Awaited<ReturnType<typeof getCurrentUser>>> }
    ) => Promise<Response>;
  },
  minimumRole: UserRole = UserRole.ADMIN
) {
  const wrappedHandlers: Record<
    string,
    (req: NextRequest) => Promise<Response>
  > = {};

  Object.entries(handlers).forEach(([method, handler]) => {
    wrappedHandlers[method] = withAdminAuth(
      async (req: NextRequest, context) => {
        if (!context?.user) {
          return new Response(
            JSON.stringify({ error: 'Authentication required' }),
            { status: 401, headers: { 'Content-Type': 'application/json' } }
          );
        }
        return handler(
          req,
          context as {
            user: NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;
          }
        );
      },
      minimumRole
    );
  });

  return wrappedHandlers;
}

/**
 * Page component wrapper with admin authentication
 */
export function withAdminPage<T extends Record<string, unknown>>(
  component: (
    props: T,
    context: { user: NonNullable<Awaited<ReturnType<typeof getCurrentUser>>> }
  ) => Promise<React.ReactElement>,
  minimumRole: UserRole = UserRole.ADMIN,
  fallbackToBasicAuth = true
) {
  return async function AdminPageWrapper(
    props: T
  ): Promise<React.ReactElement> {
    try {
      // Try RBAC first
      const user = await requireRole(minimumRole);
      return component(props, { user });
    } catch (rbacError) {
      // Log failed access attempt
      await logFailedAuditEvent(
        AuditAction.LOGIN_FAILED,
        'AdminPage',
        rbacError instanceof Error ? rbacError.message : 'Page access denied',
        undefined,
        { minimumRole }
      );

      // Fallback to basic auth if configured
      if (fallbackToBasicAuth) {
        const basicAuthValid = await requireBasicAuth();

        if (basicAuthValid) {
          return component(props, {
            user: {
              id: 'basic-auth-admin',
              email: 'admin@system',
              role: UserRole.ADMIN,
              isActive: true,
              permissions: [],
            },
          });
        }
      }

      // Throw error to let Next.js handle it properly
      throw new Error(
        rbacError instanceof Error
          ? rbacError.message
          : 'You do not have permission to access this page.'
      );
    }
  };
}

/**
 * Initialize super admin from environment variable
 */
export async function initializeSuperAdmin(): Promise<void> {
  const superAdminEmail = process.env.SUPER_ADMIN_EMAIL;

  if (!superAdminEmail) {
    console.warn('[AdminMiddleware] SUPER_ADMIN_EMAIL not configured');
    return;
  }

  try {
    const { createSuperAdmin } = await import('./rbac');
    await createSuperAdmin(superAdminEmail);
    console.log(
      `[AdminMiddleware] Super admin initialized: ${superAdminEmail}`
    );
  } catch (error) {
    console.error('[AdminMiddleware] Failed to initialize super admin:', error);
  }
}
