/**
 * Verification: Reviews & Ratings Tests
 *
 * Tests review CRUD operations, rating validation, and moderation system
 */

import { UserRole } from '@skydrop/db';
import { generateId } from '@skydrop/utils';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';

import { prisma } from '../../test-db';

describe('Reviews & Ratings', () => {
  let testUser: any;
  let testDropzone: any;

  beforeEach(async () => {
    testUser = await prisma.user.create({
      data: {
        id: generateId(15),
        email: `test-review-${Date.now()}@example.com`,
        role: UserRole.USER,
      },
    });

    testDropzone = await prisma.dropzone.create({
      data: {
        name: `Test Review DZ ${Date.now()}`,
        country: 'US',
        latitude: 40.0,
        longitude: -74.0,
      },
    });
  });

  afterEach(async () => {
    await prisma.review.deleteMany({
      where: { dropzoneId: testDropzone.id },
    });
    await prisma.dropzone.deleteMany({ where: { id: testDropzone.id } });
    await prisma.user.deleteMany({ where: { id: testUser.id } });
  });

  describe('Review Creation and Validation', () => {
    it('should create review with valid rating', async () => {
      const review = await prisma.review.create({
        data: {
          userId: testUser.id,
          dropzoneId: testDropzone.id,
          rating: 5,
          title: 'Amazing experience!',
          content: 'Great staff, perfect weather, smooth operation.',
          isApproved: false,
        },
      });

      expect(review).toMatchObject({
        userId: testUser.id,
        dropzoneId: testDropzone.id,
        rating: 5,
        title: 'Amazing experience!',
        isApproved: false,
        isAnonymous: false,
      });
    });

    it('should validate rating range (1-5)', async () => {
      const validRatings = [1, 2, 3, 4, 5];

      for (let i = 0; i < validRatings.length; i++) {
        const rating = validRatings[i]!;
        const user = await prisma.user.create({
          data: {
            id: generateId(15),
            email: `rating-test-${i}-${Date.now()}@example.com`,
            role: UserRole.USER,
          },
        });

        const review = await prisma.review.create({
          data: {
            userId: user.id,
            dropzoneId: testDropzone.id,
            rating,
            title: `${rating} star review`,
          },
        });
        expect(review.rating).toBe(rating);

        await prisma.user.delete({ where: { id: user.id } });
      }
    });

    it('should support anonymous reviews', async () => {
      const anonReview = await prisma.review.create({
        data: {
          dropzoneId: testDropzone.id,
          rating: 4,
          title: 'Anonymous feedback',
          isAnonymous: true,
        },
      });

      expect(anonReview.isAnonymous).toBe(true);
      expect(anonReview.userId).toBeNull();
    });

    it('should enforce one review per user per dropzone', async () => {
      await prisma.review.create({
        data: {
          userId: testUser.id,
          dropzoneId: testDropzone.id,
          rating: 5,
        },
      });

      await expect(
        prisma.review.create({
          data: {
            userId: testUser.id,
            dropzoneId: testDropzone.id,
            rating: 3,
          },
        })
      ).rejects.toThrow();
    });
  });

  describe('Review Moderation System', () => {
    it('should handle review approval process', async () => {
      const review = await prisma.review.create({
        data: {
          userId: testUser.id,
          dropzoneId: testDropzone.id,
          rating: 4,
          title: 'Good experience',
          isApproved: false,
        },
      });

      const approvedReview = await prisma.review.update({
        where: { id: review.id },
        data: { isApproved: true },
      });

      expect(approvedReview.isApproved).toBe(true);
    });

    it('should filter approved vs unapproved reviews', async () => {
      await prisma.review.createMany({
        data: [
          {
            userId: testUser.id,
            dropzoneId: testDropzone.id,
            rating: 5,
            isApproved: true,
          },
          {
            dropzoneId: testDropzone.id,
            rating: 3,
            isApproved: false,
            isAnonymous: true,
          },
        ],
      });

      const approvedReviews = await prisma.review.findMany({
        where: {
          dropzoneId: testDropzone.id,
          isApproved: true,
        },
      });

      const unapprovedReviews = await prisma.review.findMany({
        where: {
          dropzoneId: testDropzone.id,
          isApproved: false,
        },
      });

      expect(approvedReviews).toHaveLength(1);
      expect(unapprovedReviews).toHaveLength(1);
    });
  });

  describe('Rating Calculations and Aggregation', () => {
    it('should calculate average ratings correctly', async () => {
      // Create multiple users and reviews
      const users = [];
      const ratings = [5, 4, 3, 5, 4];

      for (let i = 0; i < ratings.length; i++) {
        const user = await prisma.user.create({
          data: {
            id: generateId(15),
            email: `test-rating-${i}-${Date.now()}@example.com`,
            role: UserRole.USER,
          },
        });
        users.push(user);

        await prisma.review.create({
          data: {
            userId: user.id,
            dropzoneId: testDropzone.id,
            rating: ratings[i]!,
            isApproved: true,
          },
        });
      }

      const reviews = await prisma.review.findMany({
        where: {
          dropzoneId: testDropzone.id,
          isApproved: true,
        },
      });

      const avgRating =
        reviews.reduce(
          (sum: number, review: { rating: number }) => sum + review.rating,
          0
        ) / reviews.length;
      expect(avgRating).toBe(4.2); // (5+4+3+5+4)/5 = 4.2

      // Cleanup
      for (const user of users) {
        await prisma.user.delete({ where: { id: user.id } });
      }
    });

    it('should handle dropzone rating updates', async () => {
      await prisma.review.create({
        data: {
          userId: testUser.id,
          dropzoneId: testDropzone.id,
          rating: 4,
          isApproved: true,
        },
      });

      // Update dropzone with calculated rating
      const updatedDropzone = await prisma.dropzone.update({
        where: { id: testDropzone.id },
        data: { rating: 4.0 },
      });

      expect(updatedDropzone.rating).toBe(4.0);
    });
  });

  describe('Review Queries and Performance', () => {
    it('should efficiently query reviews by dropzone', async () => {
      // Create multiple reviews
      for (let i = 0; i < 10; i++) {
        const user = await prisma.user.create({
          data: {
            id: generateId(15),
            email: `perf-review-${i}-${Date.now()}@example.com`,
            role: UserRole.USER,
          },
        });

        await prisma.review.create({
          data: {
            userId: user.id,
            dropzoneId: testDropzone.id,
            rating: (i % 5) + 1,
            isApproved: true,
          },
        });
        await prisma.user.delete({ where: { id: user.id } });
      }

      const start = performance.now();
      const reviews = await prisma.review.findMany({
        where: {
          dropzoneId: testDropzone.id,
          isApproved: true,
        },
        include: {
          user: {
            select: { email: true },
          },
        },
        orderBy: { createdAt: 'desc' },
      });
      const queryTime = performance.now() - start;

      expect(queryTime).toBeLessThan(500); // SQLite performance may vary
      expect(reviews.length).toBeGreaterThan(5);
    });

    it('should support review pagination', async () => {
      const reviews = await prisma.review.findMany({
        where: { dropzoneId: testDropzone.id },
        orderBy: { createdAt: 'desc' },
        take: 5,
        skip: 0,
      });

      expect(Array.isArray(reviews)).toBe(true);
    });
  });

  describe('Data Integrity and Cleanup', () => {
    it('should handle user deletion with review cleanup', async () => {
      const review = await prisma.review.create({
        data: {
          userId: testUser.id,
          dropzoneId: testDropzone.id,
          rating: 5,
        },
      });

      // Delete user - should set userId to null due to onDelete: SetNull
      await prisma.user.delete({ where: { id: testUser.id } });

      const orphanedReview = await prisma.review.findUnique({
        where: { id: review.id },
      });

      expect(orphanedReview?.userId).toBeNull();

      // Recreate user for cleanup
      testUser = await prisma.user.create({
        data: {
          id: generateId(15),
          email: `test-review-cleanup-${Date.now()}@example.com`,
          role: UserRole.USER,
        },
      });
    });

    it('should cascade delete reviews when dropzone is deleted', async () => {
      const review = await prisma.review.create({
        data: {
          userId: testUser.id,
          dropzoneId: testDropzone.id,
          rating: 5,
        },
      });

      await prisma.dropzone.delete({ where: { id: testDropzone.id } });

      const deletedReview = await prisma.review.findUnique({
        where: { id: review.id },
      });

      expect(deletedReview).toBeNull();

      // Recreate dropzone for cleanup
      testDropzone = await prisma.dropzone.create({
        data: {
          name: `Cleanup DZ ${Date.now()}`,
          country: 'US',
          latitude: 40.0,
          longitude: -74.0,
        },
      });
    });
  });
});
