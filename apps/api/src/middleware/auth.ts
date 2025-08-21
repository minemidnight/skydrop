import { UserRole, hasPermission, Permission } from '@skydrop/shared';
import { createMiddleware } from 'hono/factory';

import {
  validateSession,
  readSessionCookie,
  createSessionCookie,
  createBlankSessionCookie,
  type User,
  type Session,
} from '../lib/auth';

// Define the application's context type, which will be available in all Hono handlers.
export type AppContext = {
  Variables: {
    user: User | null;
    session: Session | null;
  };
};

// This is the primary authentication middleware.
// It replaces the incorrect JWT implementation with Lucia's session validation.
export const authMiddleware = createMiddleware<AppContext>(async (c, next) => {
  // 1. Read the session ID from the Authorization header or a cookie.
  const authHeader = c.req.header('Authorization');
  const sessionId =
    (authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null) ??
    readSessionCookie(c.req.header('Cookie') ?? '');

  // If no session ID is found, there is no user.
  if (!sessionId) {
    c.set('user', null);
    c.set('session', null);
    return c.json({ error: 'Unauthorized: No session provided' }, 401);
  }

  // 2. Validate the session with our custom auth implementation.
  const result = await validateSession(sessionId);

  // If the session is invalid, create a blank cookie to clear the client's session.
  if (!result.session) {
    const sessionCookie = createBlankSessionCookie();
    c.header('Set-Cookie', sessionCookie);
    c.set('user', null);
    c.set('session', null);
    return c.json({ error: 'Unauthorized: Invalid session' }, 401);
  }

  // 3. Set the user and session in the context for downstream handlers.
  c.set('user', result.user);
  c.set('session', result.session);

  // 4. Create/refresh session cookie
  const sessionCookie = createSessionCookie(
    result.session.id,
    result.session.expiresAt
  );
  c.header('Set-Cookie', sessionCookie);

  await next();
});

// This middleware checks if the authenticated user has a specific permission.
export const permissionMiddleware = (requiredPermission: Permission) => {
  return createMiddleware<AppContext>(async (c, next) => {
    const user = c.get('user');

    if (
      !user?.role ||
      !hasPermission(user.role as UserRole, requiredPermission)
    ) {
      return c.json({ error: 'Forbidden: Insufficient permissions' }, 403);
    }

    await next();
  });
};
