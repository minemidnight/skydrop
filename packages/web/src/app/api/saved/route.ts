import { prisma } from '@/server/db';
import { getCurrentUser, getOrCreateSessionId } from '@/lib/session';

export async function GET() {
  const user = await getCurrentUser();
  if (user) {
    const saved = await prisma.savedDropzone.findMany({
      where: { userId: user.id },
      include: { dropzone: true },
    });
    return Response.json({ saved });
  }
  const sessionId = await getOrCreateSessionId();
  const saved = await prisma.savedDropzone.findMany({
    where: { sessionId },
    include: { dropzone: true },
  });
  return Response.json({ saved });
}
