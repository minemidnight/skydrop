import { generateId } from '@skydrop/utils';
import { Hono } from 'hono';
import {
  describe,
  it,
  expect,
  beforeEach,
  afterEach,
  expectTypeOf,
} from 'vitest';


import {
  auth,
  SESSION_COOKIE_NAME,
  type AuthenticatedSession,
  type AuthenticatedUser,
} from '../../../src/lib/auth';
import { authMiddleware, type AppContext } from '../../../src/middleware/auth';
import { prisma, cleanupTestData } from '../../test-db';

describe('authMiddleware', () => {
  beforeEach(async () => {
    await cleanupTestData();
  });

  afterEach(async () => {
    await cleanupTestData();
  });

  it('attaches the authenticated session and user to the context', async () => {
    const user = await prisma.user.create({
      data: {
        id: generateId(15),
        email: `middleware-user-${Date.now()}@example.com`,
        role: 'ADMIN',
      },
    });

    const session = await auth.createSession(user.id, 1);

    const app = new Hono<AppContext>();
    app.use('*', authMiddleware);
    app.get('/', c => {
      const currentUser = c.get('user');
      const currentSession = c.get('session');

      expectTypeOf<AuthenticatedUser | null>().toEqualTypeOf<typeof currentUser>();
      expectTypeOf<AuthenticatedSession | null>().toEqualTypeOf<typeof currentSession>();

      return c.json({
        userId: currentUser?.id ?? null,
        sessionId: currentSession?.id ?? null,
      });
    });

    const response = await app.request('/', {
      headers: {
        cookie: `${SESSION_COOKIE_NAME}=${session.id}`,
      },
    });

    expect(response.status).toBe(200);
    const body = (await response.json()) as {
      userId: string | null;
      sessionId: string | null;
    };
    expect(body).toEqual({ userId: user.id, sessionId: session.id });
  });

  it('rejects requests without a valid session', async () => {
    const app = new Hono<AppContext>();
    app.use('*', authMiddleware);
    app.get('/', c => c.json({ ok: true }));

    const response = await app.request('/');
    expect(response.status).toBe(401);
    const body = (await response.json()) as { error: string };
    expect(body.error).toContain('Unauthorized');
  });
});
