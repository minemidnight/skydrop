import { prisma } from '@skydrop/db';
import { logger } from '@skydrop/shared';
import { Context } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { z } from 'zod';

import { BaseRoute, createWithLogging, emailSchema } from '../lib';
import { generateId, auth, SESSION_COOKIE_NAME } from '../lib/auth';

// Shared auth validation schemas
const magicLinkSchema = z.object({
  email: emailSchema,
});

const verifyEmailSchema = z.object({
  token: z.string().length(40, 'Invalid token format.'),
  email: emailSchema,
});

class AuthRoutes extends BaseRoute {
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
      let user = await prisma.user.findUnique({
        where: { email: lowercaseEmail },
      });

      if (!user) {
        user = await createWithLogging(
          prisma.user,
          {
            id: generateId(15),
            email: lowercaseEmail,
            name: lowercaseEmail.split('@')[0] ?? null,
          },
          undefined,
          `User created for magic link: ${lowercaseEmail}`
        );
      }

      // Create magic link token
      const token = auth.generateToken(40);
      const tokenHash = auth.hashToken(token);

      await createWithLogging(
        prisma.magicLinkToken,
        {
          userId: user!.id,
          tokenHash,
          expiresAt: new Date(Date.now() + 15 * 60 * 1000), // 15 minutes
        },
        undefined,
        `Magic link token created for user: ${user!.id}`
      );

      const verificationLink = `${
        process.env.VITE_APP_URL
      }/verify-email?token=${token}&email=${encodeURIComponent(lowercaseEmail)}`;

      logger.info(
        {
          verificationLink,
        },
        'Magic link generated for development'
      );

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

      const validTokens = await prisma.magicLinkToken.findMany({
        where: {
          userId: user.id,
          expiresAt: {
            gt: new Date(),
          },
        },
      });

      if (validTokens.length === 0) {
        return this.sendError(c, 'Invalid or expired token.', 400);
      }

      // Verify token hash
      const tokenHash = auth.hashToken(token);
      const matchingToken = validTokens.find(
        (dbToken: { tokenHash: string }) => dbToken.tokenHash === tokenHash
      );

      if (!matchingToken) {
        return this.sendError(c, 'Invalid or expired token.', 400);
      }

      // Clean up used tokens
      await prisma.magicLinkToken.deleteMany({ where: { userId: user.id } });

      // Create session
      const session = await auth.createSession(user.id);
      setCookie(c, SESSION_COOKIE_NAME, session.id, {
        path: '/',
        secure: process.env.NODE_ENV === 'production',
        httpOnly: true,
        maxAge: 60 * 60 * 24 * 30, // 30 days
        sameSite: 'Lax',
      });

      return c.redirect(process.env.VITE_APP_URL ?? '/', 302);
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
