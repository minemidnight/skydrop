import { prisma } from '@/server/db';
import {
  getCurrentUser,
  getOrCreateSessionId,
  SESSION_COOKIE_CONFIG,
} from '@/lib/session';

export async function GET() {
  const user = await getCurrentUser();
  if (user) {
    const saved = await prisma.savedDropzone.findMany({
      where: { userId: user.id },
      include: { dropzone: true },
    });
    return Response.json({ saved });
  }

  const result = await getOrCreateSessionId();
  const sessionId = result.sessionId;
  const shouldSetCookie = result.shouldSetCookie || false;
  const saved = await prisma.savedDropzone.findMany({
    where: { sessionId },
    include: { dropzone: true },
  });

  const response = Response.json({ saved });

  // Set session cookie if needed
  if (shouldSetCookie) {
    response.headers.set(
      'Set-Cookie',
      `${SESSION_COOKIE_CONFIG.name}=${sessionId}; HttpOnly; SameSite=Lax; Max-Age=${SESSION_COOKIE_CONFIG.options.maxAge}; Path=/`
    );
  }

  return response;
}
