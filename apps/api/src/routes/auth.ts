import { prisma } from '@skydrop/db';
import { logger } from '@skydrop/shared';
import { Context } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { z } from 'zod';

import { serverConfig } from '../config';
import { publicAppConfig } from '../config/public-app';
import { BaseRoute, createWithLogging, emailSchema } from '../lib';
import { generateId, auth, SESSION_COOKIE_NAME } from '../lib/auth';
import { sendMagicLinkEmail } from '../lib/email';

// Shared auth validation schemas
const magicLinkSchema = z.object({
  email: emailSchema,
});

const verifyEmailSchema = z.object({
  token: z.string().length(40, 'Invalid token format.'),
  email: emailSchema,
});

export class AuthRoutes extends BaseRoute {
  protected setupRoutes(): void {
    // POST /api/auth/magic-link - Generate and send magic link
    this.addRoute('post', '/magic-link', this.createMagicLink.bind(this));

    // GET /api/auth/verify-email - Verify token and create session
    this.addRoute('get', '/verify-email', this.verifyEmail.bind(this));

    // GET /api/auth/session - Get current session info
    this.addRoute('get', '/session', this.getSession.bind(this));

    // POST /api/auth/logout - Logout user
    this.addRoute('post', '/logout', this.logout.bind(this));
  }

  private async createMagicLink(c: Context) {
    // Validate request body
    const bodyValidation = await this.validateBody(c, magicLinkSchema);
    if (!bodyValidation.success) {
      return (bodyValidation as { success: false; response: Response })
        .response;
    }

    const { email } = (
      bodyValidation as { success: true; data: { email: string } }
    ).data;
    const lowercaseEmail = email.toLowerCase();

    try {
      // Find or create user
      const existingUser = await prisma.user.findUnique({
        where: { email: lowercaseEmail },
      });

      const user =
        existingUser ??
        (await createWithLogging(
          prisma.user,
          {
            id: generateId(15),
            email: lowercaseEmail,
            name: lowercaseEmail.split('@')[0] ?? null,
          },
          undefined,
          `User created for magic link: ${lowercaseEmail}`
        ));

      const now = new Date();
      const rateLimitWindowStart = new Date(
        now.getTime() - serverConfig.magicLink.rateLimit.windowMs
      );

      const recentRequests = await prisma.magicLinkToken.count({
        where: {
          userId: user.id,
          createdAt: { gt: rateLimitWindowStart },
        },
      });

      if (recentRequests >= serverConfig.magicLink.rateLimit.maxRequests) {
        logger.warn(
          { email: lowercaseEmail },
          'Magic link request rate limit exceeded.'
        );
        return this.sendError(
          c,
          'Too many magic link requests. Please try again later.',
          429
        );
      }

      await prisma.magicLinkToken.updateMany({
        where: { userId: user.id, usedAt: null },
        data: { usedAt: now },
      });

      // Create magic link token
      const token = auth.generateToken(40);
      const tokenHash = auth.hashToken(token);
      const expiresAt = new Date(
        now.getTime() + serverConfig.magicLink.tokenExpirationMinutes * 60 * 1000
      );

      await createWithLogging(
        prisma.magicLinkToken,
        {
          userId: user.id,
          tokenHash,
          expiresAt,
        },
        undefined,
        `Magic link token created for user: ${user.id}`
      );

      const verificationUrl = new URL('/verify-email', publicAppConfig.url);
      verificationUrl.searchParams.set('token', token);
      verificationUrl.searchParams.set('email', lowercaseEmail);

      await sendMagicLinkEmail({
        email: lowercaseEmail,
        token,
        verificationUrl: verificationUrl.toString(),
        expiresAt,
      });

      if (serverConfig.env !== 'production') {
        logger.info(
          {
            verificationLink: verificationUrl.toString(),
          },
          'Magic link generated for development'
        );
      }

      return this.sendSuccess(c, {
        message: 'Verification link sent. Please check your email.',
      });
    } catch (error) {
      logger.error({ error, email }, 'Failed to process magic link');
      return this.sendError(c, 'Could not process magic link request.');
    }
  }

  private async verifyEmail(c: Context) {
    // Validate query parameters
    const queryValidation = await this.validateQuery(c, verifyEmailSchema);
    if (!queryValidation.success) {
      return (queryValidation as { success: false; response: Response })
        .response;
    }

    const { token, email } = (
      queryValidation as {
        success: true;
        data: { token: string; email: string };
      }
    ).data;

    try {
      const user = await prisma.user.findUnique({ where: { email } });
      if (!user) {
        return this.sendError(c, 'User not found.', 400);
      }

      const now = new Date();
      const tokenHash = auth.hashToken(token);

      const matchingToken = await prisma.magicLinkToken.findFirst({
        where: {
          userId: user.id,
          tokenHash,
          expiresAt: {
            gt: now,
          },
          usedAt: null,
        },
      });

      if (!matchingToken) {
        return this.sendError(c, 'Invalid or expired token.', 400);
      }

      await prisma.magicLinkToken.update({
        where: { id: matchingToken.id },
        data: { usedAt: now },
      });

      await prisma.magicLinkToken.updateMany({
        where: {
          userId: user.id,
          usedAt: null,
          NOT: { id: matchingToken.id },
        },
        data: { usedAt: now },
      });

      // Create session
      const session = await auth.createSession(user.id);
      setCookie(c, SESSION_COOKIE_NAME, session.id, {
        path: '/',
        secure: serverConfig.env === 'production',
        httpOnly: true,
        maxAge: 60 * 60 * 24 * 30, // 30 days
        sameSite: 'Lax',
      });

      return c.redirect(publicAppConfig.url || '/', 302);
    } catch (error) {
      logger.error({ error, email }, 'Failed to verify email');
      return this.sendError(c, 'Failed to verify email token.');
    }
  }

  private async getSession(c: Context) {
    try {
      const sessionId = getCookie(c, SESSION_COOKIE_NAME);
      if (!sessionId) {
        return this.sendSuccess(c, { user: null, session: null });
      }

      const { session, user } = await auth.validateSession(sessionId);

      if (!session) {
        deleteCookie(c, SESSION_COOKIE_NAME, { path: '/' });
      }

      return this.sendSuccess(c, { user, session });
    } catch (error) {
      logger.error({ error }, 'Failed to get session');
      return this.sendError(c, 'Failed to retrieve session.');
    }
  }

  private async logout(c: Context) {
    try {
      const sessionId = getCookie(c, SESSION_COOKIE_NAME);
      if (sessionId) {
        await auth.invalidateSession(sessionId);
      }
      deleteCookie(c, SESSION_COOKIE_NAME, { path: '/' });

      return this.sendSuccess(c, { message: 'Logged out successfully' });
    } catch (error) {
      logger.error({ error }, 'Failed to logout');
      return this.sendError(c, 'Failed to logout.');
    }
  }
}

export default new AuthRoutes().getApp();
