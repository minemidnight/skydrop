import { prisma } from '@/server/db';
import { getCurrentUser, getOrCreateSessionId } from '@/lib/session';

// Merge any session-based saved items into the signed-in user's list, then clear session entries
export async function POST() {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: 'not signed in' }, { status: 401 });
  const result = await getOrCreateSessionId();
  const sessionId = result.sessionId;

  const sessionSaved = await prisma.savedDropzone.findMany({
    where: { sessionId },
  });
  if (sessionSaved.length === 0) return Response.json({ merged: 0 });

  const toUpsert = sessionSaved.map(s =>
    prisma.savedDropzone.upsert({
      where: {
        userId_dropzoneId: { userId: user.id, dropzoneId: s.dropzoneId },
      },
      update: {},
      create: { userId: user.id, dropzoneId: s.dropzoneId },
    })
  );
  await prisma.$transaction(toUpsert);
  await prisma.savedDropzone.deleteMany({ where: { sessionId } });

  return Response.json({ merged: sessionSaved.length });
}
