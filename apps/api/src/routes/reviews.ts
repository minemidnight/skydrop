import { zValidator } from '@hono/zod-validator';
import prisma from '@skydrop/db';
import { Hono } from 'hono';
import { z } from 'zod';

import logger from '../lib/logger';
import { authMiddleware, AppContext } from '../middleware/auth';

const reviewRoutes = new Hono<AppContext>();

// All review submission routes require authentication
reviewRoutes.use('*', authMiddleware);

const reviewSchema = z.object({
  dropzoneId: z.string().cuid(),
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().min(3).max(100).optional(),
  content: z.string().min(10).max(2000).optional(),
  isAnonymous: z.coerce.boolean().optional().default(false),
});

reviewRoutes.post('/', zValidator('json', reviewSchema), async c => {
  const user = c.get('user');
  if (!user) return c.json({ error: 'Unauthorized' }, 401);

  const reviewData = c.req.valid('json');

  // Check if user has already reviewed this dropzone
  const existingReview = await prisma.review.findFirst({
    where: {
      userId: user.id,
      dropzoneId: reviewData.dropzoneId,
    },
  });

  if (existingReview) {
    return c.json(
      { error: 'You have already submitted a review for this dropzone.' },
      409
    );
  }

  try {
    const newReview = await prisma.review.create({
      data: {
        ...reviewData,
        userId: user.id,
        isApproved: false, // All new reviews require moderation
      },
    });

    return c.json({ success: true, data: newReview }, 201);
  } catch (error) {
    logger.error({ err: error, userId: user.id }, 'Failed to create review');
    throw new Error('Failed to save review to the database.');
  }
});

export default reviewRoutes;
