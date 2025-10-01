import { prisma } from '@skydrop/db';
import type { Context } from 'hono';
import { getCookie } from 'hono/cookie';
import { z } from 'zod';

import { BaseRoute, createWithLogging } from '../lib';
import { auth, SESSION_COOKIE_NAME } from '../lib/auth';
import { authMiddleware, type AppContext } from '../middleware/auth';

// Shared review validation schemas
const reviewCreateSchema = z.object({
  dropzoneId: z.string().min(1, 'Dropzone ID is required'),
  rating: z.number().int().min(1).max(5),
  title: z.string().min(3).max(100).optional(),
  content: z.string().min(10).max(2000).optional(),
  isAnonymous: z.boolean().optional().default(false),
});

type ReviewCreateInput = z.infer<typeof reviewCreateSchema>;

const PROHIBITED_PHRASES = [
  'spam',
  'scam',
  'fraud',
  'abuse',
  'hate speech',
  'idiot',
  'stupid',
];

const LINK_PATTERN = /(https?:\/\/|www\.)/i;
const REPEATED_CHARACTER_PATTERN = /(.)\1{9,}/i;

type ModerationResult =
  | { ok: true }
  | {
      ok: false;
      fieldErrors: Partial<Record<'title' | 'content', string[]>>;
      message: string;
    };

const moderationErrorMessage =
  'Your review contains language that violates our community guidelines.';

function evaluateModeration(review: ReviewCreateInput): ModerationResult {
  const fieldErrors: Partial<Record<'title' | 'content', string[]>> = {};

  const checkText = (text: string): string[] => {
    const issues = new Set<string>();
    const normalized = text.toLowerCase();

    if (PROHIBITED_PHRASES.some(phrase => normalized.includes(phrase))) {
      issues.add('Please remove abusive or profane language.');
    }

    if (LINK_PATTERN.test(text)) {
      issues.add('Links are not allowed in reviews.');
    }

    if (REPEATED_CHARACTER_PATTERN.test(text)) {
      issues.add('Please avoid excessive character repetition.');
    }

    return Array.from(issues);
  };

  if (review.title) {
    const issues = checkText(review.title);
    if (issues.length > 0) {
      fieldErrors.title = issues;
    }
  }

  if (review.content) {
    const issues = checkText(review.content);
    if (issues.length > 0) {
      fieldErrors.content = issues;
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      ok: false,
      fieldErrors,
      message: moderationErrorMessage,
    };
  }

  return { ok: true };
}

class ReviewRoutes extends BaseRoute {
  protected setupRoutes(): void {
    // Apply authentication middleware to all review routes before registering handlers
    this.app.use('*', authMiddleware);

    // POST /api/reviews - Create a new review (requires auth)
    this.addRoute('post', '/', this.createReview.bind(this));
  }

  private async createReview(c: Context<AppContext>) {
    // Get authenticated user
    let user = c.get('user');

    if (!user) {
      const sessionIdFromCookie = getCookie(c, SESSION_COOKIE_NAME);

      if (sessionIdFromCookie) {
        const { session, user: validatedUser } = await auth.validateSession(
          sessionIdFromCookie
        );

        if (session && validatedUser) {
          c.set('session', session);
          c.set('user', validatedUser);
          user = validatedUser;
        }
      }
    }

    if (!user) {
      return this.sendError(c, 'Unauthorized', 401);
    }

    // Validate request body
    const bodyValidation = await this.validateBody(c, reviewCreateSchema);
    if (!bodyValidation.success) {
      return bodyValidation.response;
    }

    const { data: reviewData } = bodyValidation;
    const trimmedTitle = reviewData.title?.trim();
    const trimmedContent = reviewData.content?.trim();
    const sanitizedReviewData: ReviewCreateInput = {
      ...reviewData,
      title: trimmedTitle,
      content: trimmedContent,
    };

    // Check if user has already reviewed this dropzone
    const existingReview = await prisma.review.findFirst({
      where: {
        userId: user.id,
        dropzoneId: sanitizedReviewData.dropzoneId,
      },
    });

    if (existingReview) {
      return this.sendError(
        c,
        'You have already submitted a review for this dropzone.',
        409
      );
    }

    const moderationResult = evaluateModeration(sanitizedReviewData);
    if (!moderationResult.ok) {
      return c.json(
        {
          error: moderationResult.message,
          fieldErrors: moderationResult.fieldErrors,
        },
        422
      );
    }

    const duplicateCheckContent = sanitizedReviewData.content;
    if (typeof duplicateCheckContent === 'string' && duplicateCheckContent.length > 0) {
      const normalizedDuplicateContent = duplicateCheckContent.trim().toLowerCase();

      const exactMatch = await prisma.review.findFirst({
        where: {
          dropzoneId: sanitizedReviewData.dropzoneId,
          content: duplicateCheckContent,
        },
      });

      let hasDuplicateContent = Boolean(exactMatch);

      if (!hasDuplicateContent && normalizedDuplicateContent.length > 0) {
        const reviewsWithContent = await prisma.review.findMany({
          where: {
            dropzoneId: sanitizedReviewData.dropzoneId,
            content: {
              not: null,
            },
          },
          select: {
            id: true,
            content: true,
          },
        });

        hasDuplicateContent = reviewsWithContent.some(review => {
          if (typeof review.content !== 'string') {
            return false;
          }

          return review.content.trim().toLowerCase() === normalizedDuplicateContent;
        });
      }

      if (hasDuplicateContent) {
        return c.json(
          {
            error: 'A similar review has already been submitted for this dropzone.',
            fieldErrors: {
              content: [
                'Please share unique feedback—an identical review already exists for this dropzone.',
              ],
            },
          },
          409
        );
      }
    }

    // Create the review
    const newReview = await createWithLogging(
      prisma.review,
      {
        ...sanitizedReviewData,
        userId: user.id,
        isApproved: false, // All new reviews require moderation
      },
      undefined,
      `Review created by user ${user.id} for dropzone ${sanitizedReviewData.dropzoneId}`
    );

    return this.sendSuccess(c, newReview, 201);
  }
}

// Create the routes with authentication middleware
const reviewRoutes = new ReviewRoutes().getApp();

export default reviewRoutes;
