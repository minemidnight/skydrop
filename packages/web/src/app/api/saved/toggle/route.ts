import { prisma } from '@/server/db';
import { getCurrentUser, getOrCreateSessionId } from '@/lib/session';

export async function POST(req: Request) {
  const user = await getCurrentUser();
  const sessionId = user ? undefined : await getOrCreateSessionId();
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
  if (existing) {
    await prisma.savedDropzone.delete({ where: { id: existing.id } });
    return Response.json({ saved: false });
  } else {
    await prisma.savedDropzone.create({
      data: { sessionId, userId: user?.id, dropzoneId },
    });
    return Response.json({ saved: true });
  }
}
