/**
 * Guest User Saved Dropzones Test Suite
 * Tests anonymous user session-based dropzone saving functionality
 */

import { PrismaClient } from '@prisma/client';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';

import { generateId } from '../../../src/lib/auth';

const prisma = new PrismaClient();

describe('Guest User Saved Dropzones', () => {
  let testDropzone: any;
  let sessionId: string;

  beforeEach(async () => {
    // Create test dropzone
    testDropzone = await prisma.dropzone.create({
      data: {
        name: 'Guest Test Dropzone',
        country: 'United States',
        latitude: 40.7128,
        longitude: -74.006,
        description: 'Test dropzone for guest saves',
      },
    });

    // Generate session ID for guest user
    sessionId = generateId(40);
  });

  afterEach(async () => {
    // Cleanup
    await prisma.savedDropzone.deleteMany({
      where: { sessionId },
    });
    await prisma.session.deleteMany({
      where: { id: sessionId },
    });
    await prisma.dropzone.delete({
      where: { id: testDropzone.id },
    });
  });

  describe('Session-based Save Operations', () => {
    it('should save dropzone for guest user with session ID', async () => {
      // Create session first
      const session = await prisma.session.create({
        data: {
          id: sessionId,
          expiresAt: new Date(Date.now() + 3600 * 1000),
          userId: 'guest-user-id', // Placeholder for guest
        },
      });

      // Save dropzone to session
      const savedDropzone = await prisma.savedDropzone.create({
        data: {
          sessionId: session.id,
          dropzoneId: testDropzone.id,
        },
        include: {
          dropzone: true,
          session: true,
        },
      });

      expect(savedDropzone).toMatchObject({
        sessionId: session.id,
        dropzoneId: testDropzone.id,
        userId: null, // Guest user has no userId
      });
      expect(savedDropzone.dropzone.name).toBe('Guest Test Dropzone');
      expect(savedDropzone.session?.id).toBe(session.id);
    });

    it('should retrieve saved dropzones for guest session', async () => {
      // Create session and saved dropzone
      const session = await prisma.session.create({
        data: {
          id: sessionId,
          expiresAt: new Date(Date.now() + 3600 * 1000),
          userId: 'guest-user-id',
        },
      });

      await prisma.savedDropzone.create({
        data: {
          sessionId: session.id,
          dropzoneId: testDropzone.id,
        },
      });

      // Retrieve saved dropzones for session
      const savedDropzones = await prisma.savedDropzone.findMany({
        where: { sessionId: session.id },
        include: { dropzone: true },
      });

      expect(savedDropzones).toHaveLength(1);
      expect(savedDropzones[0].dropzone.name).toBe('Guest Test Dropzone');
    });

    it('should handle duplicate saves for same session-dropzone combination', async () => {
      const session = await prisma.session.create({
        data: {
          id: sessionId,
          expiresAt: new Date(Date.now() + 3600 * 1000),
          userId: 'guest-user-id',
        },
      });

      // Create first save
      await prisma.savedDropzone.create({
        data: {
          sessionId: session.id,
          dropzoneId: testDropzone.id,
        },
      });

      // Attempt duplicate save should fail due to unique constraint
      await expect(
        prisma.savedDropzone.create({
          data: {
            sessionId: session.id,
            dropzoneId: testDropzone.id,
          },
        })
      ).rejects.toThrow();
    });

    it('should remove saved dropzone for guest session', async () => {
      const session = await prisma.session.create({
        data: {
          id: sessionId,
          expiresAt: new Date(Date.now() + 3600 * 1000),
          userId: 'guest-user-id',
        },
      });

      const savedDropzone = await prisma.savedDropzone.create({
        data: {
          sessionId: session.id,
          dropzoneId: testDropzone.id,
        },
      });

      // Remove the saved dropzone
      await prisma.savedDropzone.delete({
        where: { id: savedDropzone.id },
      });

      // Verify removal
      const remaining = await prisma.savedDropzone.findMany({
        where: { sessionId: session.id },
      });
      expect(remaining).toHaveLength(0);
    });
  });

  describe('Session Expiration and Cleanup', () => {
    it('should cascade delete saved dropzones when session expires', async () => {
      const expiredSession = await prisma.session.create({
        data: {
          id: sessionId,
          expiresAt: new Date(Date.now() - 1000), // Already expired
          userId: 'guest-user-id',
        },
      });

      const savedDropzone = await prisma.savedDropzone.create({
        data: {
          sessionId: expiredSession.id,
          dropzoneId: testDropzone.id,
        },
      });

      // Delete expired session
      await prisma.session.delete({
        where: { id: expiredSession.id },
      });

      // Verify saved dropzone was cascade deleted
      const orphanedSaves = await prisma.savedDropzone.findMany({
        where: { id: savedDropzone.id },
      });
      expect(orphanedSaves).toHaveLength(0);
    });

    it('should handle multiple dropzones saved in same session', async () => {
      const session = await prisma.session.create({
        data: {
          id: sessionId,
          expiresAt: new Date(Date.now() + 3600 * 1000),
          userId: 'guest-user-id',
        },
      });

      // Create additional test dropzone
      const testDropzone2 = await prisma.dropzone.create({
        data: {
          name: 'Guest Test Dropzone 2',
          country: 'Canada',
          latitude: 43.6532,
          longitude: -79.3832,
        },
      });

      // Save multiple dropzones
      await prisma.savedDropzone.create({
        data: {
          sessionId: session.id,
          dropzoneId: testDropzone.id,
        },
      });

      await prisma.savedDropzone.create({
        data: {
          sessionId: session.id,
          dropzoneId: testDropzone2.id,
        },
      });

      // Verify both are saved
      const savedDropzones = await prisma.savedDropzone.findMany({
        where: { sessionId: session.id },
        include: { dropzone: true },
        orderBy: { createdAt: 'asc' },
      });

      expect(savedDropzones).toHaveLength(2);
      expect(savedDropzones[0].dropzone.name).toBe('Guest Test Dropzone');
      expect(savedDropzones[1].dropzone.name).toBe('Guest Test Dropzone 2');

      // Cleanup additional dropzone
      await prisma.dropzone.delete({ where: { id: testDropzone2.id } });
    });
  });

  describe('Edge Cases and Error Handling', () => {
    it('should handle saving dropzone with invalid session ID', async () => {
      await expect(
        prisma.savedDropzone.create({
          data: {
            sessionId: 'non-existent-session',
            dropzoneId: testDropzone.id,
          },
        })
      ).rejects.toThrow();
    });

    it('should handle saving non-existent dropzone', async () => {
      const session = await prisma.session.create({
        data: {
          id: sessionId,
          expiresAt: new Date(Date.now() + 3600 * 1000),
          userId: 'guest-user-id',
        },
      });

      await expect(
        prisma.savedDropzone.create({
          data: {
            sessionId: session.id,
            dropzoneId: 'non-existent-dropzone',
          },
        })
      ).rejects.toThrow();
    });

    it('should maintain data integrity when dropzone is deleted', async () => {
      const session = await prisma.session.create({
        data: {
          id: sessionId,
          expiresAt: new Date(Date.now() + 3600 * 1000),
          userId: 'guest-user-id',
        },
      });

      const tempDropzone = await prisma.dropzone.create({
        data: {
          name: 'Temp Dropzone',
          country: 'UK',
          latitude: 51.5074,
          longitude: -0.1278,
        },
      });

      const savedDropzone = await prisma.savedDropzone.create({
        data: {
          sessionId: session.id,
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
  });

  describe('Performance and Indexing', () => {
    it('should efficiently query saved dropzones by session', async () => {
      const session = await prisma.session.create({
        data: {
          id: sessionId,
          expiresAt: new Date(Date.now() + 3600 * 1000),
          userId: 'guest-user-id',
        },
      });

      // Create multiple saves to test query performance
      await Promise.all([
        prisma.savedDropzone.create({
          data: {
            sessionId: session.id,
            dropzoneId: testDropzone.id,
          },
        }),
      ]);

      const start = performance.now();
      const results = await prisma.savedDropzone.findMany({
        where: { sessionId: session.id },
        include: { dropzone: true },
      });
      const queryTime = performance.now() - start;

      expect(results).toHaveLength(1);
      expect(queryTime).toBeLessThan(50); // Should be fast due to indexing
    });
  });
});
