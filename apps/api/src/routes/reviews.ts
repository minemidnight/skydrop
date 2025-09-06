import { prisma } from '@skydrop/db';
import { Context } from 'hono';
import { z } from 'zod';

import { BaseRoute, createWithLogging } from '../lib';
import { authMiddleware } from '../middleware/auth';

// Shared review validation schemas
const reviewCreateSchema = z.object({
  dropzoneId: z.string().min(1, 'Dropzone ID is required'),
  rating: z.number().int().min(1).max(5),
  title: z.string().min(3).max(100).optional(),
  content: z.string().min(10).max(2000).optional(),
  isAnonymous: z.boolean().optional().default(false),
});

class ReviewRoutes extends BaseRoute {
  protected setupRoutes(): void {
    // POST /api/reviews - Create a new review (requires auth)
    this.addRoute('post', '/', this.createReview.bind(this));
  }

  private async createReview(c: Context) {
    // Get authenticated user
    const user = c.get('user');
    if (!user) {
      return this.sendError(c, 'Unauthorized', 401);
    }

    // Validate request body
    const bodyValidation = await this.validateBody(c, reviewCreateSchema);
    if (!bodyValidation.success) {
      return (bodyValidation as { success: false; response: Response })
        .response;
    }

    const reviewData = (bodyValidation as { success: true; data: any }).data;

    // Check if user has already reviewed this dropzone
    const existingReview = await prisma.review.findFirst({
      where: {
        userId: user.id,
        dropzoneId: reviewData.dropzoneId,
      },
    });

    if (existingReview) {
      return this.sendError(
        c,
        'You have already submitted a review for this dropzone.',
        409
      );
    }

    // Create the review
    const newReview = await createWithLogging(
      prisma.review,
      {
        ...reviewData,
        userId: user.id,
        isApproved: false, // All new reviews require moderation
      },
      undefined,
      `Review created by user ${user.id} for dropzone ${reviewData.dropzoneId}`
    );

    return this.sendSuccess(c, newReview, 201);
  }
}

// Create the routes with authentication middleware
const reviewRoutes = new ReviewRoutes().getApp();

// All review routes require authentication
reviewRoutes.use('*', authMiddleware);

export default reviewRoutes;
