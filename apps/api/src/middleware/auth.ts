// Use any types for now to get build working
type User = any;
type Session = any;
import { UserRole, hasPermission, Permission } from '@skydrop/shared';
import { getCookie, deleteCookie } from 'hono/cookie';
import { createMiddleware } from 'hono/factory';

import { auth, SESSION_COOKIE_NAME } from '../lib/auth';

export type AppContext = {
  Variables: {
    user: User | null;
    session: Session | null;
  };
};

export const authMiddleware = createMiddleware<AppContext>(async (c, next) => {
  const sessionId = getCookie(c, SESSION_COOKIE_NAME);
  if (!sessionId) {
    c.set('user', null);
    c.set('session', null);
    return c.json({ error: 'Unauthorized: No session provided' }, 401);
  }

  const { session, user } = await auth.validateSession(sessionId);

  if (!session) {
    deleteCookie(c, SESSION_COOKIE_NAME, { path: '/' });
    return c.json({ error: 'Unauthorized: Invalid session' }, 401);
  }

  c.set('user', user);
  c.set('session', session);
  return await next();
});

export const permissionMiddleware = (requiredPermission: Permission) => {
  return createMiddleware<AppContext>(async (c, next) => {
    const user = c.get('user');

    if (
      !user?.role ||
      !hasPermission(user.role as UserRole, requiredPermission)
    ) {
      return c.json({ error: 'Forbidden: Insufficient permissions' }, 403);
    }

    return await next();
  });
};
