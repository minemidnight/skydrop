import { prisma } from '@/server/db';

export async function GET(req: Request) {
  const url = new URL(req.url);
  const segments = url.pathname.split('/');
  const id = segments[segments.length - 1] || '';

  const dz = await prisma.dropzone.findUnique({ where: { id } });
  if (!dz) return Response.json({ error: 'Not found' }, { status: 404 });
  return Response.json({ dropzone: dz });
}
