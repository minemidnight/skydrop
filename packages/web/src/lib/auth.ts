import { randomBytes } from 'crypto';
import { cookies } from 'next/headers';
import { prisma } from '@/server/db';
import { attachSessionToUser } from '@/lib/session';
import { getCurrentUser } from '@/lib/rbac';

const LOGIN_COOKIE = 'skydrop_login';

export function generateToken(length = 32): string {
  return randomBytes(length).toString('hex');
}

export async function createMagicLinkToken(email: string) {
  const token = generateToken(24);
  const expiresAt = new Date(Date.now() + 1000 * 60 * 15); // 15 minutes
  await prisma.magicLinkToken.create({ data: { email, token, expiresAt } });
  return token;
}

export async function consumeMagicLinkToken(token: string) {
  const record = await prisma.magicLinkToken.findUnique({ where: { token } });
  if (!record) return null;
  if (record.usedAt) return null;
  if (record.expiresAt.getTime() < Date.now()) return null;

  await prisma.magicLinkToken.update({
    where: { token },
    data: { usedAt: new Date() },
  });

  let user = await prisma.user.findUnique({ where: { email: record.email } });
  if (!user) {
    user = await prisma.user.create({ data: { email: record.email } });
  }

  await attachSessionToUser(user.id);

  const jar = await cookies();
  jar.set(LOGIN_COOKIE, '1', {
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 30,
  });
  return user;
}

export async function signOut() {
  const jar = await cookies();
  jar.delete(LOGIN_COOKIE);
}

/**
 * Get current authenticated user
 * Wrapper around getCurrentUser from RBAC for consistency
 */
export async function getUser() {
  const userContext = await getCurrentUser();
  if (!userContext) {
    return null;
  }

  // Return the user data from the database
  return await prisma.user.findUnique({
    where: { id: userContext.id },
  });
}
