import { randomBytes, createHash } from 'crypto';

import { prisma } from '@skydrop/db';
import type { Prisma, Session, User } from '@skydrop/db';
import { generateId } from '@skydrop/utils';
import * as argon2 from 'argon2';

// Production-ready authentication utilities
export type AuthenticatedSession = Prisma.SessionGetPayload<{
  include: { user: true };
}>;

export type AuthenticatedUser = AuthenticatedSession['user'];

export class AuthManager {
  /**
   * Hash a password using Argon2
   */
  async hashPassword(password: string): Promise<string> {
    return argon2.hash(password, {
      type: argon2.argon2id,
      memoryCost: 2 ** 16, // 64 MB
      timeCost: 3,
      parallelism: 1,
    });
  }

  /**
   * Verify a password against its hash
   */
  async verifyPassword(password: string, hash: string): Promise<boolean> {
    try {
      return await argon2.verify(hash, password);
    } catch {
      return false;
    }
  }

  /**
   * Generate a secure random token
   */
  generateToken(length: number = 40): string {
    const bytes = randomBytes(Math.ceil(length / 2));
    return bytes.toString('hex').slice(0, length);
  }

  /**
   * Hash a token for storage (one-way)
   */
  hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  /**
   * Create a new session for a user
   */
  async createSession(
    userId: string,
    expiresInDays: number = 30
  ): Promise<Session> {
    const sessionId = this.generateToken(32);
    const expiresAt = new Date(
      Date.now() + expiresInDays * 24 * 60 * 60 * 1000
    );

    const session = await prisma.session.create({
      data: {
        id: sessionId,
        userId,
        expiresAt,
      },
    });

    return session;
  }

  /**
   * Validate a session and return user data
   */
  async validateSession(
    sessionId: string
  ): Promise<{
    session: AuthenticatedSession | null;
    user: AuthenticatedUser | null;
  }> {
    const session = await prisma.session.findUnique({
      where: { id: sessionId },
      include: { user: true },
    });

    if (!session || session.expiresAt < new Date()) {
      return { session: null, user: null };
    }

    return { session, user: session.user };
  }

  /**
   * Invalidate a session
   */
  async invalidateSession(sessionId: string) {
    await prisma.session.deleteMany({
      where: { id: sessionId },
    });
  }

  /**
   * Clean up expired sessions (maintenance function)
   */
  async cleanupExpiredSessions() {
    await prisma.session.deleteMany({
      where: {
        expiresAt: {
          lt: new Date(),
        },
      },
    });
  }
}

export const auth = new AuthManager();

export const SESSION_COOKIE_NAME = 'session';

// Re-export for convenience within the API
export { generateId };

// Re-export user and session types for convenience
export type { User, Session };

// Legacy alias for backward compatibility
export const oslo = auth;
