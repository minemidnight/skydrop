/**
 * Registered User Saved Dropzones Test Suite
 * Tests authenticated user database persistence for saved dropzones
 */

import { UserRole, prisma } from '@skydrop/db';
import { generateId } from '@skydrop/utils';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';

describe('Registered User Saved Dropzones', () => {
  let testUser: any;
  let testDropzone: any;
  let testDropzone2: any;

  beforeEach(async () => {
    // Create test user
    testUser = await prisma.user.create({
      data: {
        id: generateId(15),
        email: `registered-saves-test-${Date.now()}@example.com`,
        role: UserRole.USER,
        isActive: true,
      },
    });

    // Create test dropzones
    testDropzone = await prisma.dropzone.create({
      data: {
        name: 'Registered User Test Dropzone',
        country: 'United States',
        latitude: 40.7128,
        longitude: -74.006,
        description: 'Primary test dropzone for registered user saves',
      },
    });

    testDropzone2 = await prisma.dropzone.create({
      data: {
        name: 'Secondary Test Dropzone',
        country: 'Canada',
        latitude: 43.6532,
        longitude: -79.3832,
        description: 'Secondary test dropzone for multiple saves testing',
      },
    });
  });

  afterEach(async () => {
    // Cleanup in proper order due to foreign key constraints
    // Check if testUser exists (some tests set it to null for cascade delete testing)
    if (testUser) {
      await prisma.savedDropzone.deleteMany({
        where: { userId: testUser.id },
      });
      await prisma.session.deleteMany({
        where: { userId: testUser.id },
      });
      await prisma.user.deleteMany({ where: { id: testUser.id } });
    }
    await prisma.dropzone.deleteMany({ where: { id: testDropzone.id } });
    await prisma.dropzone.deleteMany({ where: { id: testDropzone2.id } });
  });

  describe('User-based Save Operations', () => {
    it('should save dropzone for authenticated user', async () => {
      const savedDropzone = await prisma.savedDropzone.create({
        data: {
          userId: testUser.id,
          dropzoneId: testDropzone.id,
        },
        include: {
          user: true,
          dropzone: true,
        },
      });

      expect(savedDropzone).toMatchObject({
        userId: testUser.id,
        dropzoneId: testDropzone.id,
        sessionId: null, // Authenticated users don't need sessionId
      });
      expect(savedDropzone.user?.email).toBe(testUser.email);
      expect(savedDropzone.dropzone.name).toBe('Registered User Test Dropzone');
    });

    it('should retrieve all saved dropzones for user', async () => {
      // Save multiple dropzones
      await prisma.savedDropzone.create({
        data: {
          userId: testUser.id,
          dropzoneId: testDropzone.id,
        },
      });

      await prisma.savedDropzone.create({
        data: {
          userId: testUser.id,
          dropzoneId: testDropzone2.id,
        },
      });

      // Retrieve all saved dropzones
      const savedDropzones = await prisma.savedDropzone.findMany({
        where: { userId: testUser.id },
        include: { dropzone: true },
        orderBy: { createdAt: 'desc' },
      });

      expect(savedDropzones).toHaveLength(2);
      expect(savedDropzones[0]?.dropzone.name).toBe('Secondary Test Dropzone');
      expect(savedDropzones[1]?.dropzone.name).toBe(
        'Registered User Test Dropzone'
      );
    });

    it('should enforce unique constraint on user-dropzone combinations', async () => {
      // Create first save
      await prisma.savedDropzone.create({
        data: {
          userId: testUser.id,
          dropzoneId: testDropzone.id,
        },
      });

      // Attempt duplicate save should fail
      await expect(
        prisma.savedDropzone.create({
          data: {
            userId: testUser.id,
            dropzoneId: testDropzone.id,
          },
        })
      ).rejects.toThrow();
    });

    it('should remove saved dropzone for user', async () => {
      const savedDropzone = await prisma.savedDropzone.create({
        data: {
          userId: testUser.id,
          dropzoneId: testDropzone.id,
        },
      });

      // Remove the saved dropzone
      await prisma.savedDropzone.delete({
        where: { id: savedDropzone.id },
      });

      // Verify removal
      const remaining = await prisma.savedDropzone.findMany({
        where: { userId: testUser.id },
      });
      expect(remaining).toHaveLength(0);
    });

    it('should toggle save status correctly', async () => {
      // Initially no saves
      let savedDropzones = await prisma.savedDropzone.findMany({
        where: { userId: testUser.id, dropzoneId: testDropzone.id },
      });
      expect(savedDropzones).toHaveLength(0);

      // Save dropzone (toggle on)
      const saved = await prisma.savedDropzone.create({
        data: {
          userId: testUser.id,
          dropzoneId: testDropzone.id,
        },
      });

      savedDropzones = await prisma.savedDropzone.findMany({
        where: { userId: testUser.id, dropzoneId: testDropzone.id },
      });
      expect(savedDropzones).toHaveLength(1);

      // Remove dropzone (toggle off)
      await prisma.savedDropzone.delete({
        where: { id: saved.id },
      });

      savedDropzones = await prisma.savedDropzone.findMany({
        where: { userId: testUser.id, dropzoneId: testDropzone.id },
      });
      expect(savedDropzones).toHaveLength(0);
    });
  });

  describe('Data Persistence and Cross-Session', () => {
    it('should persist saved dropzones across user sessions', async () => {
      // Save dropzone
      await prisma.savedDropzone.create({
        data: {
          userId: testUser.id,
          dropzoneId: testDropzone.id,
        },
      });

      // Create and delete multiple sessions (simulating login/logout)
      const session1 = await prisma.session.create({
        data: {
          id: generateId(40),
          userId: testUser.id,
          expiresAt: new Date(Date.now() + 3600 * 1000),
        },
      });

      await prisma.session.delete({ where: { id: session1.id } });

      const session2 = await prisma.session.create({
        data: {
          id: generateId(40),
          userId: testUser.id,
          expiresAt: new Date(Date.now() + 3600 * 1000),
        },
      });

      // Saved dropzones should still exist
      const savedDropzones = await prisma.savedDropzone.findMany({
        where: { userId: testUser.id },
        include: { dropzone: true },
      });

      expect(savedDropzones).toHaveLength(1);
      expect(savedDropzones[0]?.dropzone.name).toBe(
        'Registered User Test Dropzone'
      );

      // Cleanup
      await prisma.session.delete({ where: { id: session2.id } });
    });

    it('should maintain saves when user profile is updated', async () => {
      // Save dropzone
      await prisma.savedDropzone.create({
        data: {
          userId: testUser.id,
          dropzoneId: testDropzone.id,
        },
      });

      // Update user profile
      await prisma.user.update({
        where: { id: testUser.id },
        data: {
          email: `updated-${testUser.email}`,
          role: UserRole.MODERATOR,
        },
      });

      // Saved dropzones should still exist
      const savedDropzones = await prisma.savedDropzone.findMany({
        where: { userId: testUser.id },
        include: { dropzone: true },
      });

      expect(savedDropzones).toHaveLength(1);
      expect(savedDropzones[0]?.dropzone.name).toBe(
        'Registered User Test Dropzone'
      );
    });

    it('should cascade delete saved dropzones when user is deleted', async () => {
      const savedDropzone = await prisma.savedDropzone.create({
        data: {
          userId: testUser.id,
          dropzoneId: testDropzone.id,
        },
      });

      const savedDropzoneId = savedDropzone.id;

      // Delete user (skip cleanup in afterEach for this test)
      await prisma.user.delete({ where: { id: testUser.id } });
      testUser = null; // Prevent cleanup

      // Verify saved dropzone was cascade deleted
      const orphanedSaves = await prisma.savedDropzone.findMany({
        where: { id: savedDropzoneId },
      });
      expect(orphanedSaves).toHaveLength(0);
    });
  });

  describe('User Authorization and Privacy', () => {
    it('should only return saved dropzones for the correct user', async () => {
      // Create another user
      const otherUser = await prisma.user.create({
        data: {
          id: generateId(15),
          email: `other-user-${Date.now()}@example.com`,
          role: UserRole.USER,
        },
      });

      try {
        // Save dropzone for original user
        await prisma.savedDropzone.create({
          data: {
            userId: testUser.id,
            dropzoneId: testDropzone.id,
          },
        });

        // Save different dropzone for other user
        await prisma.savedDropzone.create({
          data: {
            userId: otherUser.id,
            dropzoneId: testDropzone2.id,
          },
        });

        // Query for original user's saves
        const userSaves = await prisma.savedDropzone.findMany({
          where: { userId: testUser.id },
          include: { dropzone: true },
        });

        // Query for other user's saves
        const otherUserSaves = await prisma.savedDropzone.findMany({
          where: { userId: otherUser.id },
          include: { dropzone: true },
        });

        expect(userSaves).toHaveLength(1);
        expect(userSaves[0]?.dropzone.name).toBe(
          'Registered User Test Dropzone'
        );

        expect(otherUserSaves).toHaveLength(1);
        expect(otherUserSaves[0]?.dropzone.name).toBe('Secondary Test Dropzone');

        // Verify no cross-contamination
        expect(userSaves[0]?.userId).toBe(testUser.id);
        expect(otherUserSaves[0]?.userId).toBe(otherUser.id);
      } finally {
        // Cleanup other user
        await prisma.savedDropzone.deleteMany({
          where: { userId: otherUser.id },
        });
        await prisma.user.delete({ where: { id: otherUser.id } });
      }
    });

    it('should handle large numbers of saved dropzones efficiently', async () => {
      // Create multiple dropzones for testing
      const dropzones = await Promise.all(
        Array.from({ length: 10 }, (_, i) =>
          prisma.dropzone.create({
            data: {
              name: `Performance Test Dropzone ${i + 1}`,
              country: 'United States',
              latitude: 40 + i * 0.1,
              longitude: -74 + i * 0.1,
            },
          })
        )
      );

      try {
        // Save all dropzones for user
        await Promise.all(
          dropzones.map(dz =>
            prisma.savedDropzone.create({
              data: {
                userId: testUser.id,
                dropzoneId: dz.id,
              },
            })
          )
        );

        // Test query performance
        const start = performance.now();
        const savedDropzones = await prisma.savedDropzone.findMany({
          where: { userId: testUser.id },
          include: { dropzone: true },
          orderBy: { createdAt: 'desc' },
        });
        const queryTime = performance.now() - start;

        expect(savedDropzones).toHaveLength(10);
        expect(queryTime).toBeLessThan(100); // Should be fast due to indexing
      } finally {
        // Cleanup performance test dropzones
        await Promise.all(
          dropzones.map(dz => prisma.dropzone.delete({ where: { id: dz.id } }))
        );
      }
    });
  });

  describe('Error Handling and Edge Cases', () => {
    it('should handle saving non-existent dropzone', async () => {
      await expect(
        prisma.savedDropzone.create({
          data: {
            userId: testUser.id,
            dropzoneId: 'non-existent-dropzone',
          },
        })
      ).rejects.toThrow();
    });

    it('should handle saving with non-existent user', async () => {
      await expect(
        prisma.savedDropzone.create({
          data: {
            userId: 'non-existent-user',
            dropzoneId: testDropzone.id,
          },
        })
      ).rejects.toThrow();
    });

    it('should maintain data integrity when dropzone is deleted', async () => {
      const tempDropzone = await prisma.dropzone.create({
        data: {
          name: 'Temporary Dropzone',
          country: 'Australia',
          latitude: -33.8688,
          longitude: 151.2093,
        },
      });

      const savedDropzone = await prisma.savedDropzone.create({
        data: {
          userId: testUser.id,
          dropzoneId: tempDropzone.id,
        },
      });

      // Delete dropzone should cascade delete saved dropzone
      await prisma.dropzone.delete({
        where: { id: tempDropzone.id },
      });

      const orphanedSaves = await prisma.savedDropzone.findMany({
        where: { id: savedDropzone.id },
      });
      expect(orphanedSaves).toHaveLength(0);
    });

    it('should handle concurrent save operations', async () => {
      // Simulate multiple concurrent save attempts
      const savePromises = Array.from({ length: 5 }, (_, i) =>
        prisma.savedDropzone
          .create({
            data: {
              userId: testUser.id,
              dropzoneId: i === 0 ? testDropzone.id : testDropzone2.id, // Mix of dropzones
            },
          })
          .catch(err => ({ error: err.message }))
      );

      const results = await Promise.all(savePromises);

      // Should have successful saves and some constraint violations
      const successful = results.filter(r => !('error' in r));

      expect(successful.length).toBeGreaterThan(0);
      expect(successful.length).toBeLessThanOrEqual(2); // Max 2 unique dropzones
    });
  });
});
