import { zValidator } from '@hono/zod-validator';
import { Hono } from 'hono';
import { z } from 'zod';

import prisma from '@skydrop/db';
import { authMiddleware, AppContext } from '../middleware/auth';

const savedRoutes = new Hono<AppContext>();

// Protect all routes in this file
savedRoutes.use('*', authMiddleware);

// GET /api/saved - Get the current user's saved dropzones
savedRoutes.get('/', async c => {
  const user = c.get('user');
  if (!user) return c.json({ error: 'Unauthorized' }, 401);

  const savedDropzones = await prisma.savedDropzone.findMany({
    where: { userId: user.id },
    include: {
      dropzone: true, // Include the full dropzone details
    },
    orderBy: { createdAt: 'desc' },
  });

  return c.json(savedDropzones.map(s => s.dropzone));
});

const toggleSchema = z.object({
  dropzoneId: z.string(),
});

// POST /api/saved/toggle - Add or remove a dropzone from saved list
savedRoutes.post('/toggle', zValidator('json', toggleSchema), async c => {
  const { dropzoneId } = c.req.valid('json');
  const user = c.get('user');
  if (!user) return c.json({ error: 'Unauthorized' }, 401);

  const existing = await prisma.savedDropzone.findUnique({
    where: {
      userId_dropzoneId: {
        userId: user.id,
        dropzoneId,
      },
    },
  });

  if (existing) {
    // It exists, so we remove it
    await prisma.savedDropzone.delete({ where: { id: existing.id } });
    return c.json({ saved: false });
  } else {
    // It doesn't exist, so we add it
    await prisma.savedDropzone.create({
      data: {
        userId: user.id,
        dropzoneId,
      },
    });
    return c.json({ saved: true });
  }
});

export default savedRoutes;
