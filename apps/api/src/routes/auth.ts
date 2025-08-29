import { zValidator } from '@hono/zod-validator';
import { prisma } from '@skydrop/db';
import { Argon2id } from 'oslo/password';
import { TimeSpan, createDate } from 'oslo';
import { Hono } from 'hono';
import { z } from 'zod';
import { setCookie, getCookie, deleteCookie } from 'hono/cookie';

import { oslo, generateId, SESSION_COOKIE_NAME } from '../lib/auth';
import logger from '../lib/logger';

const authRoutes = new Hono();

const emailSchema = z.object({
  email: z.string().email('Invalid email format.'),
});

// 1. Generate and send magic link
authRoutes.post('/magic-link', zValidator('json', emailSchema), async c => {
  const { email } = c.req.valid('json');
  const lowercaseEmail = email.toLowerCase();

  try {
    let user = await prisma.user.findUnique({
      where: { email: lowercaseEmail },
    });
    if (!user) {
      user = await prisma.user.create({
        data: {
          id: generateId(15),
          email: lowercaseEmail,
          name: lowercaseEmail.split('@')[0] ?? null,
        },
      });
    }

    const token = generateId(40);
    const tokenHash = await new Argon2id().hash(token);

    await prisma.magicLinkToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt: createDate(new TimeSpan(15, 'm')), // 15 minutes
      },
    });

    const verificationLink = `${
      process.env.VITE_APP_URL ?? 'http://localhost:47200'
    }/verify-email?token=${token}&email=${encodeURIComponent(lowercaseEmail)}`;

    logger.info({ verificationLink }, 'Magic link generated for development');

    return c.json({
      success: true,
      message: 'Verification link sent. Please check your email.',
    });
  } catch (error) {
    logger.error({ err: error, email }, 'Failed to process magic link');
    return c.json({ error: 'Could not process magic link request.' }, 500);
  }
});

// 2. Verify the token and create a session
authRoutes.get('/verify-email', async c => {
  const { token, email } = c.req.query();

  if (!token || !email) {
    return c.json({ error: 'Invalid verification link.' }, 400);
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    return c.json({ error: 'User not found.' }, 400);
  }

  const validTokens = await prisma.magicLinkToken.findMany({
    where: {
      userId: user.id,
      expiresAt: {
        gt: new Date(),
      },
    },
  });

  if (validTokens.length === 0) {
    return c.json({ error: 'Invalid or expired token.' }, 400);
  }

  const argon2 = new Argon2id();
  const matchingToken = validTokens.find(dbToken =>
    argon2.verify(dbToken.tokenHash, token)
  );

  if (!matchingToken) {
    return c.json({ error: 'Invalid or expired token.' }, 400);
  }

  await prisma.magicLinkToken.deleteMany({ where: { userId: user.id } });

  const session = await oslo.createSession(user.id);
  setCookie(c, SESSION_COOKIE_NAME, session.id, {
    path: '/',
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    maxAge: 60 * 60 * 24 * 30, // 30 days
    sameSite: 'Lax',
  });

  return c.redirect(process.env.VITE_APP_URL ?? '/', 302);
});

// 3. Get current session info
authRoutes.get('/session', async c => {
  const sessionId = getCookie(c, SESSION_COOKIE_NAME);
  if (!sessionId) {
    return c.json({ user: null, session: null });
  }

  const { session, user } = await oslo.validateSession(sessionId);

  if (!session) {
    deleteCookie(c, SESSION_COOKIE_NAME, { path: '/' });
  }

  return c.json({ user, session });
});

// 4. Logout
authRoutes.post('/logout', async c => {
  const sessionId = getCookie(c, SESSION_COOKIE_NAME);
  if (sessionId) {
    await oslo.invalidateSession(sessionId);
  }
  deleteCookie(c, SESSION_COOKIE_NAME, { path: '/' });
  return c.json({ message: 'Logged out' });
});

export default authRoutes;