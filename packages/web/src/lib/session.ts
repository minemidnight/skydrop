import { cookies } from 'next/headers';
import { prisma } from '@/server/db';

const SESSION_COOKIE = 'skydrop_session';

export async function getOrCreateSessionId(): Promise<{
  sessionId: string;
  shouldSetCookie?: boolean;
}> {
  const jar = await cookies();
  const existing = jar.get(SESSION_COOKIE)?.value;
  if (existing) return { sessionId: existing };

  const session = await prisma.session.create({ data: {} });
  return { sessionId: session.id, shouldSetCookie: true };
}

export async function getSession(): Promise<{
  session: any;
  shouldSetCookie?: boolean;
}> {
  const jar = await cookies();
  const existing = jar.get(SESSION_COOKIE)?.value;
  if (!existing) {
    const session = await prisma.session.create({ data: {} });
    return { session, shouldSetCookie: true };
  }
  const session = await prisma.session.findUnique({ where: { id: existing } });
  if (session) return { session };

  // If cookie references a non-existent session, recreate
  const recreated = await prisma.session.create({ data: {} });
  return { session: recreated, shouldSetCookie: true };
}

export async function getCurrentUser() {
  const { session } = await getSession();
  if (!session.userId) return null;
  return prisma.user.findUnique({ where: { id: session.userId } });
}

export async function attachSessionToUser(userId: string) {
  const { session } = await getSession();
  if (session.userId === userId) return session;
  const updated = await prisma.session.update({
    where: { id: session.id },
    data: { userId },
  });
  // Migrate any session saved items to user
  const sessionSaved = await prisma.savedDropzone.findMany({
    where: { sessionId: session.id },
  });
  if (sessionSaved.length > 0) {
    await prisma.$transaction([
      ...sessionSaved.map(s =>
        prisma.savedDropzone.upsert({
          where: { userId_dropzoneId: { userId, dropzoneId: s.dropzoneId } },
          update: {},
          create: { userId, dropzoneId: s.dropzoneId },
        })
      ),
      prisma.savedDropzone.deleteMany({ where: { sessionId: session.id } }),
    ]);
  }
  return updated;
}

// Helper function to get session cookie configuration
export const SESSION_COOKIE_CONFIG = {
  name: SESSION_COOKIE,
  options: {
    httpOnly: true,
    sameSite: 'lax' as const,
    maxAge: 60 * 60 * 24 * 365,
  },
};
