import { zValidator } from '@hono/zod-validator';
import { Prisma, prisma } from '@skydrop/db';
import { hasPermission, PERMISSIONS, logger } from '@skydrop/shared';
import { AuditAction, SubmissionStatus } from '@skydrop/types';
import { Hono } from 'hono';
import { z } from 'zod';

import { sendSubmissionStatusEmail } from '../lib/email';
import { authMiddleware, AppContext } from '../middleware/auth';
import { getMonthlyRevenue, type MonthlyRevenue } from '../services/billing';
import { recordSubmissionStatusTransition } from '../services/submission-events';

const getDropzoneName = (payload: Prisma.JsonValue): string => {
  if (payload && typeof payload === 'object' && !Array.isArray(payload)) {
    const name = (payload as Record<string, unknown>).name;
    if (typeof name === 'string' && name.trim().length > 0) {
      return name;
    }
  }
  return 'SkyDrop submission';
};

const adminRoutes = new Hono<AppContext>();

// Apply authentication and role-checking middleware to all admin routes
adminRoutes.use('*', authMiddleware, async (c, next) => {
  const user = c.get('user');
  // Broaden permission check for admin section
  if (
    !user ||
    (!hasPermission(user.role, PERMISSIONS.MODERATE_SUBMISSIONS) &&
      !hasPermission(user.role, PERMISSIONS.MODERATE_REVIEWS))
  ) {
    return c.json({ error: 'Forbidden: Insufficient permissions' }, 403);
  }
  return await next();
});

// GET /api/admin/stats - Now includes pending reviews and recent reviews
adminRoutes.get('/stats', async c => {
  const statsPromise = prisma.$transaction([
    prisma.user.count(),
    prisma.dropzone.count(),
    prisma.dropzoneSubmission.count({
      where: { status: SubmissionStatus.PENDING },
    }),
    prisma.review.count({ where: { isApproved: false } }),
    prisma.dropzoneSubmission.findMany({
      where: { status: SubmissionStatus.PENDING },
      orderBy: { createdAt: 'desc' },
      take: 5,
    }),
    prisma.review.findMany({
      where: { isApproved: false },
      orderBy: { createdAt: 'desc' },
      take: 5,
      include: { user: { select: { email: true } } },
    }),
  ]);

  const monthlyRevenuePromise: Promise<MonthlyRevenue | null> = getMonthlyRevenue().catch(
    (error: unknown) => {
      logger.error(
        { err: error },
        'Failed to retrieve monthly revenue for admin stats.'
      );
      return null;
    }
  );

  const [
    [
      totalUsers,
      activeDropzones,
      pendingSubmissions,
      pendingReviews,
      recentSubmissions,
      recentReviews,
    ],
    monthlyRevenue,
  ] = await Promise.all([statsPromise, monthlyRevenuePromise]);

  return c.json({
    totalUsers,
    activeDropzones,
    pendingSubmissions,
    pendingReviews,
    recentSubmissions,
    recentReviews,
    monthlyRevenue,
  });
});

// --- Submission Routes ---
adminRoutes.get('/submissions', async c => {
  const limit = c.req.query('limit')
    ? parseInt(c.req.query('limit') ?? '50', 10)
    : 50;
  try {
    const submissions = await prisma.dropzoneSubmission.findMany({
      where: { status: SubmissionStatus.PENDING },
      orderBy: { createdAt: 'asc' },
      take: limit,
    });
    return c.json(submissions);
  } catch (error) {
    logger.error({ err: error }, 'Failed to fetch submissions');
    return c.json({ error: 'Failed to fetch submissions.' }, 500);
  }
});

const submissionActionSchema = z.object({
  decisionNote: z.string().optional(),
});

adminRoutes.post(
  '/submissions/:id/approve',
  zValidator('json', submissionActionSchema),
  async c => {
    const submissionId = c.req.param('id');
    const { decisionNote } = c.req.valid('json');
    const adminUser = c.get('user');
    if (!adminUser) return c.json({ error: 'Unauthorized' }, 401);

    try {
      const submission = await prisma.dropzoneSubmission.findUnique({
        where: { id: submissionId },
      });
      if (!submission || submission.status !== SubmissionStatus.PENDING) {
        return c.json(
          { error: 'Submission not found or already processed' },
          404
        );
      }
      const payload = submission.payload as Prisma.DropzoneCreateInput;
      const { updatedSubmission } = await prisma.$transaction(
        async (tx: Prisma.TransactionClient) => {
          const dropzone = await tx.dropzone.upsert({
            where: { id: submission.dropzoneId ?? `__new__${submission.id}` },
            update: payload as Prisma.DropzoneUpdateInput,
            create: payload,
          });
          const updatedSubmission = await tx.dropzoneSubmission.update({
            where: { id: submissionId },
            data: {
              status: SubmissionStatus.APPROVED,
              decisionNote: decisionNote ?? null,
              decidedAt: new Date(),
              dropzoneId: dropzone.id,
            },
          });

          await recordSubmissionStatusTransition({
            tx,
            submissionId,
            previousStatus:
              SubmissionStatus[
                submission.status as keyof typeof SubmissionStatus
              ],
            nextStatus: SubmissionStatus.APPROVED,
            actorId: adminUser.id,
            actorEmail: adminUser.email,
            metadata: {
              dropzoneId: dropzone.id,
              decisionNote: decisionNote ?? null,
            },
            auditAction: AuditAction.SUBMISSION_APPROVED,
            auditDetails: {
              dropzoneId: dropzone.id,
              adminNote: decisionNote ?? null,
            },
          });

          return { updatedSubmission };
        }
      );

      if (updatedSubmission.submitterEmail) {
        try {
          await sendSubmissionStatusEmail({
            submissionId: updatedSubmission.id,
            dropzoneName: getDropzoneName(submission.payload),
            submitterEmail: updatedSubmission.submitterEmail,
            status: SubmissionStatus.APPROVED,
            decisionNote: decisionNote ?? null,
          });
        } catch (emailError) {
          logger.error(
            { err: emailError, submissionId },
            'Failed to deliver submission approval email.'
          );
        }
      }

      return c.json(updatedSubmission);
    } catch (error) {
      logger.error(
        { err: error, submissionId },
        'Failed to approve submission'
      );
      return c.json(
        { error: `Failed to approve submission ${submissionId}` },
        500
      );
    }
  }
);

adminRoutes.post(
  '/submissions/:id/reject',
  zValidator('json', submissionActionSchema),
  async c => {
    const submissionId = c.req.param('id');
    const { decisionNote } = c.req.valid('json');
    const adminUser = c.get('user');
    if (!adminUser) return c.json({ error: 'Unauthorized' }, 401);

    try {
      const updatedSubmission = await prisma.$transaction(async tx => {
        const result = await tx.dropzoneSubmission.update({
          where: {
            id: submissionId,
            status: SubmissionStatus.PENDING,
          },
          data: {
            status: SubmissionStatus.REJECTED,
            decisionNote: decisionNote ?? null,
            decidedAt: new Date(),
          },
        });

        await recordSubmissionStatusTransition({
          tx,
          submissionId,
          previousStatus: SubmissionStatus.PENDING,
          nextStatus: SubmissionStatus.REJECTED,
          actorId: adminUser.id,
          actorEmail: adminUser.email,
          metadata: {
            decisionNote: decisionNote ?? null,
          },
          auditAction: AuditAction.SUBMISSION_REJECTED,
          auditDetails: {
            adminNote: decisionNote ?? null,
          },
        });

        return result;
      });

      if (updatedSubmission.submitterEmail) {
        try {
          await sendSubmissionStatusEmail({
            submissionId: updatedSubmission.id,
            dropzoneName: getDropzoneName(updatedSubmission.payload),
            submitterEmail: updatedSubmission.submitterEmail,
            status: SubmissionStatus.REJECTED,
            decisionNote: decisionNote ?? null,
          });
        } catch (emailError) {
          logger.error(
            { err: emailError, submissionId },
            'Failed to deliver submission rejection email.'
          );
        }
      }

      return c.json(updatedSubmission);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && (error as any).code === 'P2025') {
        return c.json(
          { error: 'Pending submission not found or already processed' },
          404
        );
      }
      return c.json(
        { error: 'Pending submission not found or already processed' },
        404
      );
    }
  }
);

// --- Review Moderation Routes ---
adminRoutes.get('/reviews', async c => {
  const limit = c.req.query('limit')
    ? parseInt(c.req.query('limit') ?? '50', 10)
    : 50;
  try {
    const reviews = await prisma.review.findMany({
      where: { isApproved: false },
      orderBy: { createdAt: 'asc' },
      take: limit,
      include: {
        dropzone: { select: { name: true } },
        user: { select: { email: true } },
      },
    });
    return c.json(reviews);
  } catch (error) {
    logger.error({ err: error }, 'Failed to fetch pending reviews');
    return c.json({ error: 'Failed to fetch pending reviews.' }, 500);
  }
});

adminRoutes.post('/reviews/:id/approve', async c => {
  const reviewId = c.req.param('id');
  const adminUser = c.get('user');
  if (!adminUser) return c.json({ error: 'Unauthorized' }, 401);

  try {
    const updatedReview = await prisma.review.update({
      where: { id: reviewId, isApproved: false },
      data: { isApproved: true },
    });
    await prisma.auditLog.create({
      data: {
        action: AuditAction.REVIEW_APPROVED,
        userId: adminUser.id,
        resourceType: 'Review',
        resourceId: reviewId,
      },
    });
    return c.json(updatedReview);
  } catch {
    return c.json(
      { error: 'Pending review not found or already processed' },
      404
    );
  }
});

adminRoutes.post('/reviews/:id/reject', async c => {
  const reviewId = c.req.param('id');
  const adminUser = c.get('user');
  if (!adminUser) return c.json({ error: 'Unauthorized' }, 401);

  try {
    // We perform a hard delete for rejected reviews
    await prisma.review.delete({
      where: { id: reviewId, isApproved: false },
    });
    await prisma.auditLog.create({
      data: {
        action: AuditAction.REVIEW_REJECTED,
        userId: adminUser.id,
        resourceType: 'Review',
        resourceId: reviewId,
      },
    });
    return c.json({ success: true });
  } catch {
    return c.json(
      { error: 'Pending review not found or already processed' },
      404
    );
  }
});

export default adminRoutes;
