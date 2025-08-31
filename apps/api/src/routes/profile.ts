import { prisma } from '@skydrop/db';
import { Hono } from 'hono';

import { authMiddleware, AppContext } from '../middleware/auth';

const profileRoutes = new Hono<AppContext>();

// Apply authentication to all profile routes
profileRoutes.use('*', authMiddleware);

profileRoutes.get('/me', async c => {
  const userPayload = c.get('user');
  if (!userPayload) return c.json({ error: 'Unauthorized' }, 401);

  try {
    const user = await prisma.user.findUnique({
      where: { id: userPayload.id },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        createdAt: true,
      },
    });

    if (!user) {
      return c.json({ error: 'User not found' }, 404);
    }

    const [savedDropzonesCount, jumpHistoryCount] = await prisma.$transaction([
      prisma.savedDropzone.count({ where: { userId: user.id } }),
      // jumpHistoryCount would be based on a real jump log model
      prisma.review.count({ where: { userId: user.id } }),
    ]);

    return c.json({
      ...user,
      savedDropzonesCount,
      jumpHistoryCount,
    });
  } catch {
    throw new Error('Failed to fetch user profile.');
  }
});

export default profileRoutes;
