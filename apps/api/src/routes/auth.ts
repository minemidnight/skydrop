import { zValidator } from '@hono/zod-validator';
import { prisma } from '@skydrop/db';
import { Hono } from 'hono';
import { z } from 'zod';

import {
  generateId,
  hashPassword,
  createSession,
  createSessionCookie,
  createBlankSessionCookie,
  readSessionCookie,
  validateSession,
  invalidateSession,
  createDate,
} from '../lib/auth';

const authRoutes = new Hono();

const emailSchema = z.object({
  email: z.string().email('Invalid email format.'),
});

// 1. Generate and send magic link
authRoutes.post('/magic-link', zValidator('json', emailSchema), async c => {
  const { email } = c.req.valid('json');

  let user = await prisma.user.findUnique({ where: { email } });
  user ??= await prisma.user.create({
    data: { id: generateId(15), email, name: email.split('@')[0] ?? null },
  });

  const token = generateId();
  const tokenHash = await hashPassword(token);

  await prisma.magicLinkToken.create({
    data: {
      userId: user.id,
      tokenHash,
      expiresAt: createDate({ amount: 15, unit: 'm' }), // 15 minutes
    },
  });

  // const verificationLink = `${process.env.APP_URL}/verify-email?token=${token}`;

  // In a real app, we would send an email here.
  // Development: logger.info({ email, verificationLink }, 'Magic link generated');

  return c.json({
    message: 'Verification link sent. Please check your email.',
  });
});

// 2. Verify the token and create a session
authRoutes.get('/verify', async c => {
  const token = c.req.query('token');
  if (!token) {
    return c.json({ error: 'Invalid token' }, 400);
  }

  const tokenHash = await hashPassword(token);

  const magicLink = await prisma.magicLinkToken.findUnique({
    where: { tokenHash },
  });

  if (!magicLink || magicLink.expiresAt < new Date()) {
    return c.json({ error: 'Invalid or expired token' }, 400);
  }

  // Invalidate the token
  await prisma.magicLinkToken.delete({ where: { id: magicLink.id } });

  const session = await createSession(magicLink.userId);
  const sessionCookie = createSessionCookie(session.id, session.expiresAt);

  c.header('Set-Cookie', sessionCookie);
  return c.redirect(process.env.APP_URL ?? '/', 302);
});

authRoutes.get('/session', async c => {
  const sessionId = readSessionCookie(c.req.header('Cookie') ?? '');
  if (!sessionId) {
    return c.json({ user: null, session: null });
  }

  const result = await validateSession(sessionId);

  if (!result.session) {
    const sessionCookie = createBlankSessionCookie();
    c.header('Set-Cookie', sessionCookie);
    return c.json({ user: null, session: null });
  }

  const sessionCookie = createSessionCookie(
    result.session.id,
    result.session.expiresAt
  );
  c.header('Set-Cookie', sessionCookie);

  return c.json({ user: result.user, session: result.session });
});

authRoutes.post('/logout', async c => {
  const sessionId = readSessionCookie(c.req.header('Cookie') ?? '');
  if (sessionId) {
    await invalidateSession(sessionId);
  }
  const sessionCookie = createBlankSessionCookie();
  c.header('Set-Cookie', sessionCookie);
  return c.json({ message: 'Logged out' });
});

export default authRoutes;
