import { PrismaClient } from '@prisma/client';
import { sha256 } from '@oslojs/crypto';
import { encodeHex } from '@oslojs/encoding';
import { randomBytes } from 'crypto';

import { prisma } from '@skydrop/db';

export interface Session {
  id: string;
  userId: string;
  expiresAt: Date;
}

export interface User {
  id: string;
  email: string;
  name: string | null;
  role: 'USER' | 'MODERATOR' | 'ADMIN' | 'SUPER_ADMIN';
}

export interface DatabaseUserAttributes {
  email: string;
  name: string | null;
  role: 'USER' | 'MODERATOR' | 'ADMIN' | 'SUPER_ADMIN';
}

// Generate a secure session ID
function generateSessionId(): string {
  const bytes = randomBytes(25);
  return encodeHex(bytes);
}

const sessionExpiresInSeconds = 60 * 60 * 24 * 30; // 30 days

export async function createSession(userId: string): Promise<Session> {
  const now = new Date();
  const sessionId = generateSessionId();
  const expiresAt = new Date(now.getTime() + 1000 * sessionExpiresInSeconds);

  const session = await prisma.session.create({
    data: {
      id: sessionId,
      userId,
      expiresAt,
    },
  });

  return {
    id: session.id,
    userId: session.userId,
    expiresAt: session.expiresAt,
  };
}

export async function validateSession(
  sessionId: string
): Promise<{ session: Session; user: User } | { session: null; user: null }> {
  const now = new Date();

  const session = await prisma.session.findUnique({
    where: { id: sessionId },
    include: { user: true },
  });

  if (!session || !session.user) {
    return { session: null, user: null };
  }

  if (now >= session.expiresAt) {
    await prisma.session.delete({ where: { id: sessionId } });
    return { session: null, user: null };
  }

  // Refresh session if it's halfway through its lifetime
  if (
    now.getTime() >=
    session.expiresAt.getTime() - (1000 * sessionExpiresInSeconds) / 2
  ) {
    const newExpiresAt = new Date(Date.now() + 1000 * sessionExpiresInSeconds);
    await prisma.session.update({
      where: { id: sessionId },
      data: { expiresAt: newExpiresAt },
    });
    session.expiresAt = newExpiresAt;
  }

  return {
    session: {
      id: session.id,
      userId: session.userId,
      expiresAt: session.expiresAt,
    },
    user: {
      id: session.user.id,
      email: session.user.email,
      name: session.user.name,
      role: session.user.role as 'USER' | 'MODERATOR' | 'ADMIN' | 'SUPER_ADMIN',
    },
  };
}

export async function invalidateSession(sessionId: string): Promise<void> {
  await prisma.session.delete({ where: { id: sessionId } });
}

export async function invalidateAllSessions(userId: string): Promise<void> {
  await prisma.session.deleteMany({ where: { userId } });
}

export async function createUser(data: {
  email: string;
  name?: string;
  role?: 'USER' | 'MODERATOR' | 'ADMIN' | 'SUPER_ADMIN';
}): Promise<User> {
  const user = await prisma.user.create({
    data: {
      email: data.email,
      name: data.name || null,
      role: data.role || 'USER',
    },
  });

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role as 'USER' | 'MODERATOR' | 'ADMIN' | 'SUPER_ADMIN',
  };
}

export async function getUserById(userId: string): Promise<User | null> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) return null;

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role as 'USER' | 'MODERATOR' | 'ADMIN' | 'SUPER_ADMIN',
  };
}

export async function getUserByEmail(email: string): Promise<User | null> {
  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user) return null;

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role as 'USER' | 'MODERATOR' | 'ADMIN' | 'SUPER_ADMIN',
  };
}

// Cookie management functions
export function createSessionCookie(
  sessionId: string,
  expiresAt: Date
): string {
  const isProd = process.env.NODE_ENV === 'production';
  const secure = isProd ? '; Secure' : '';

  return `session=${sessionId}; HttpOnly; SameSite=Lax; Expires=${expiresAt.toUTCString()}; Path=/; Max-Age=${sessionExpiresInSeconds}${secure}`;
}

export function createBlankSessionCookie(): string {
  const isProd = process.env.NODE_ENV === 'production';
  const secure = isProd ? '; Secure' : '';

  return `session=; HttpOnly; SameSite=Lax; Max-Age=0; Path=/${secure}`;
}

export function readSessionCookie(cookieHeader: string): string | null {
  const cookies = cookieHeader.split(';').map(c => c.trim());
  const sessionCookie = cookies.find(c => c.startsWith('session='));

  if (!sessionCookie) return null;

  const sessionId = sessionCookie.split('=')[1];
  return sessionId === '' ? null : sessionId;
}

// Utility functions
export function generateId(): string {
  return generateSessionId();
}

export function generateId(length: number): string {
  const bytes = randomBytes(Math.ceil(length / 2));
  return encodeHex(bytes).slice(0, length);
}

export async function hashPassword(password: string): Promise<string> {
  const hash = await sha256(password);
  return encodeHex(hash);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  const passwordHash = await sha256(password);
  const passwordHashHex = encodeHex(passwordHash);
  return passwordHashHex === hash;
}

// Re-export crypto utilities for use in other modules
export { sha256 } from '@oslojs/crypto';
export { encodeHex } from '@oslojs/encoding';

// Time utilities for magic links
export function createDate(timeSpan: { amount: number; unit: string }): Date {
  const now = new Date();
  const { amount, unit } = timeSpan;

  switch (unit) {
    case 'm': // minutes
      return new Date(now.getTime() + amount * 60 * 1000);
    case 'h': // hours
      return new Date(now.getTime() + amount * 60 * 60 * 1000);
    case 'd': // days
      return new Date(now.getTime() + amount * 24 * 60 * 60 * 1000);
    default:
      throw new Error(`Unsupported time unit: ${unit}`);
  }
}

export class TimeSpan {
  constructor(
    public amount: number,
    public unit: string
  ) {}
}
