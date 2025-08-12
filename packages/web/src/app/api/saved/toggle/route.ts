import { prisma } from '@/server/db';
import {
  getCurrentUser,
  getOrCreateSessionId,
  SESSION_COOKIE_CONFIG,
} from '@/lib/session';

export async function POST(req: Request) {
  const user = await getCurrentUser();
  let sessionId: string | undefined;
  let shouldSetCookie = false;

  if (!user) {
    const result = await getOrCreateSessionId();
    sessionId = result.sessionId;
    shouldSetCookie = result.shouldSetCookie || false;
  }
  const { dropzoneId } = await req.json().catch(() => ({}));
  if (!dropzoneId)
    return Response.json({ error: 'dropzoneId required' }, { status: 400 });

  const existing = user
    ? await prisma.savedDropzone.findUnique({
        where: { userId_dropzoneId: { userId: user.id, dropzoneId } },
      })
    : await prisma.savedDropzone.findUnique({
        where: { sessionId_dropzoneId: { sessionId: sessionId!, dropzoneId } },
      });
  let response: Response;

  if (existing) {
    await prisma.savedDropzone.delete({ where: { id: existing.id } });
    response = Response.json({ saved: false });
  } else {
    await prisma.savedDropzone.create({
      data: { sessionId, userId: user?.id, dropzoneId },
    });
    response = Response.json({ saved: true });
  }

  // Set session cookie if needed
  if (shouldSetCookie && sessionId) {
    response.headers.set(
      'Set-Cookie',
      `${SESSION_COOKIE_CONFIG.name}=${sessionId}; HttpOnly; SameSite=Lax; Max-Age=${SESSION_COOKIE_CONFIG.options.maxAge}; Path=/`
    );
  }

  return response;
}
