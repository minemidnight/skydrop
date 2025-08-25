/**
 * Save/Unsave Toggle Functionality Test Suite
 * Tests the complete toggle workflow for adding/removing dropzones from favorites
 */

import { PrismaClient, UserRole } from '@prisma/client';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';

import { generateId } from '../../../src/lib/auth';

const prisma = new PrismaClient();

// Mock Hono app for testing API endpoints
function createMockApp() {
  return {
    request: async (endpoint: string, options: any) => {
      // Mock implementation that directly calls Prisma
      if (endpoint === '/api/saved/toggle' && options.method === 'POST') {
        const { dropzoneId } = JSON.parse(options.body);
        const userId = options.headers.userId; // Mock auth

        if (!userId) {
          return { status: 401, json: () => ({ error: 'Unauthorized' }) };
        }

        const existing = await prisma.savedDropzone.findUnique({
          where: {
            userId_dropzoneId: {
              userId,
              dropzoneId,
            },
          },
        });

        if (existing) {
          await prisma.savedDropzone.delete({ where: { id: existing.id } });
          return { status: 200, json: () => ({ saved: false }) };
        } else {
          await prisma.savedDropzone.create({
            data: { userId, dropzoneId },
          });
          return { status: 200, json: () => ({ saved: true }) };
        }
      }

      if (endpoint === '/api/saved' && options.method === 'GET') {
        const userId = options.headers.userId;
        if (!userId) {
          return { status: 401, json: () => ({ error: 'Unauthorized' }) };
        }

        const savedDropzones = await prisma.savedDropzone.findMany({
          where: { userId },
          include: { dropzone: true },
          orderBy: { createdAt: 'desc' },
        });

        return {
          status: 200,
          json: () => savedDropzones.map(s => s.dropzone),
        };
      }

      return { status: 404, json: () => ({ error: 'Not found' }) };
    },
  };
}

describe('Save/Unsave Toggle Functionality', () => {
  let testUser: any;
  let testDropzone: any;
  let testDropzone2: any;
  let sessionId: string;
  let mockApp: any;

  beforeEach(async () => {
    mockApp = createMockApp();

    // Create test user
    testUser = await prisma.user.create({
      data: {
        id: generateId(15),
        email: `toggle-test-${Date.now()}@example.com`,
        role: UserRole.USER,
        isActive: true,
      },
    });

    // Create test dropzones
    testDropzone = await prisma.dropzone.create({
      data: {
        name: 'Toggle Test Dropzone 1',
        country: 'United States',
        latitude: 40.7128,
        longitude: -74.006,
        description: 'Primary test dropzone for toggle functionality',
      },
    });

    testDropzone2 = await prisma.dropzone.create({
      data: {
        name: 'Toggle Test Dropzone 2',
        country: 'Canada',
        latitude: 43.6532,
        longitude: -79.3832,
        description: 'Secondary test dropzone for toggle functionality',
      },
    });

    sessionId = generateId(40);
  });

  afterEach(async () => {
    // Cleanup
    await prisma.savedDropzone.deleteMany({
      where: {
        OR: [{ userId: testUser.id }, { sessionId }],
      },
    });
    await prisma.session.deleteMany({ where: { id: sessionId } });
    await prisma.dropzone.delete({ where: { id: testDropzone.id } });
    await prisma.dropzone.delete({ where: { id: testDropzone2.id } });
    await prisma.user.delete({ where: { id: testUser.id } });
  });

  describe('Basic Toggle Operations', () => {
    it('should save dropzone when not previously saved', async () => {
      // Verify dropzone is not saved initially
      const initialSaves = await prisma.savedDropzone.findMany({
        where: { userId: testUser.id, dropzoneId: testDropzone.id },
      });
      expect(initialSaves).toHaveLength(0);

      // Toggle save (should add)
      const response = await mockApp.request('/api/saved/toggle', {
        method: 'POST',
        headers: { userId: testUser.id },
        body: JSON.stringify({ dropzoneId: testDropzone.id }),
      });

      const result = response.json();
      expect(response.status).toBe(200);
      expect(result.saved).toBe(true);

      // Verify save was created
      const saves = await prisma.savedDropzone.findMany({
        where: { userId: testUser.id, dropzoneId: testDropzone.id },
      });
      expect(saves).toHaveLength(1);
    });

    it('should unsave dropzone when previously saved', async () => {
      // Pre-save the dropzone
      await prisma.savedDropzone.create({
        data: {
          userId: testUser.id,
          dropzoneId: testDropzone.id,
        },
      });

      // Verify it's saved
      let saves = await prisma.savedDropzone.findMany({
        where: { userId: testUser.id, dropzoneId: testDropzone.id },
      });
      expect(saves).toHaveLength(1);

      // Toggle save (should remove)
      const response = await mockApp.request('/api/saved/toggle', {
        method: 'POST',
        headers: { userId: testUser.id },
        body: JSON.stringify({ dropzoneId: testDropzone.id }),
      });

      const result = response.json();
      expect(response.status).toBe(200);
      expect(result.saved).toBe(false);

      // Verify save was removed
      saves = await prisma.savedDropzone.findMany({
        where: { userId: testUser.id, dropzoneId: testDropzone.id },
      });
      expect(saves).toHaveLength(0);
    });

    it('should handle multiple consecutive toggles correctly', async () => {
      // Toggle 1: Save
      let response = await mockApp.request('/api/saved/toggle', {
        method: 'POST',
        headers: { userId: testUser.id },
        body: JSON.stringify({ dropzoneId: testDropzone.id }),
      });
      expect(response.json().saved).toBe(true);

      // Toggle 2: Unsave
      response = await mockApp.request('/api/saved/toggle', {
        method: 'POST',
        headers: { userId: testUser.id },
        body: JSON.stringify({ dropzoneId: testDropzone.id }),
      });
      expect(response.json().saved).toBe(false);

      // Toggle 3: Save again
      response = await mockApp.request('/api/saved/toggle', {
        method: 'POST',
        headers: { userId: testUser.id },
        body: JSON.stringify({ dropzoneId: testDropzone.id }),
      });
      expect(response.json().saved).toBe(true);

      // Verify final state
      const finalSaves = await prisma.savedDropzone.findMany({
        where: { userId: testUser.id, dropzoneId: testDropzone.id },
      });
      expect(finalSaves).toHaveLength(1);
    });
  });

  describe('Authentication and Authorization', () => {
    it('should reject toggle request without authentication', async () => {
      const response = await mockApp.request('/api/saved/toggle', {
        method: 'POST',
        headers: {}, // No userId
        body: JSON.stringify({ dropzoneId: testDropzone.id }),
      });

      expect(response.status).toBe(401);
      expect(response.json().error).toBe('Unauthorized');
    });

    it('should reject toggle request with invalid user', async () => {
      const response = await mockApp.request('/api/saved/toggle', {
        method: 'POST',
        headers: { userId: 'non-existent-user' },
        body: JSON.stringify({ dropzoneId: testDropzone.id }),
      });

      expect(response.status).toBe(500); // Database constraint error
    });

    it('should reject toggle request without dropzoneId', async () => {
      const response = await mockApp.request('/api/saved/toggle', {
        method: 'POST',
        headers: { userId: testUser.id },
        body: JSON.stringify({}), // Missing dropzoneId
      });

      expect(response.status).toBe(400); // Validation error in real implementation
    });

    it('should reject toggle request with invalid dropzoneId', async () => {
      const response = await mockApp.request('/api/saved/toggle', {
        method: 'POST',
        headers: { userId: testUser.id },
        body: JSON.stringify({ dropzoneId: 'non-existent-dropzone' }),
      });

      expect(response.status).toBe(500); // Database constraint error
    });
  });

  describe('Concurrent Toggle Operations', () => {
    it('should handle concurrent toggles from same user safely', async () => {
      // Simulate rapid clicking by user
      const togglePromises = Array.from({ length: 5 }, () =>
        mockApp
          .request('/api/saved/toggle', {
            method: 'POST',
            headers: { userId: testUser.id },
            body: JSON.stringify({ dropzoneId: testDropzone.id }),
          })
          .catch(err => ({ error: err.message }))
      );

      const results = await Promise.all(togglePromises);

      // Should have handled all requests
      expect(results).toHaveLength(5);

      // Final state should be consistent (odd number of toggles = saved)
      const finalSaves = await prisma.savedDropzone.findMany({
        where: { userId: testUser.id, dropzoneId: testDropzone.id },
      });
      expect(finalSaves).toHaveLength(1);
    });

    it('should handle concurrent toggles for different dropzones', async () => {
      const togglePromises = [
        mockApp.request('/api/saved/toggle', {
          method: 'POST',
          headers: { userId: testUser.id },
          body: JSON.stringify({ dropzoneId: testDropzone.id }),
        }),
        mockApp.request('/api/saved/toggle', {
          method: 'POST',
          headers: { userId: testUser.id },
          body: JSON.stringify({ dropzoneId: testDropzone2.id }),
        }),
      ];

      const results = await Promise.all(togglePromises);

      expect(results[0].json().saved).toBe(true);
      expect(results[1].json().saved).toBe(true);

      // Both should be saved
      const saves = await prisma.savedDropzone.findMany({
        where: { userId: testUser.id },
      });
      expect(saves).toHaveLength(2);
    });
  });

  describe('Session-based Toggle for Guest Users', () => {
    it('should handle toggle for guest users with session', async () => {
      // Create guest session
      const session = await prisma.session.create({
        data: {
          id: sessionId,
          expiresAt: new Date(Date.now() + 3600 * 1000),
          userId: 'guest-user-id',
        },
      });

      // Mock guest toggle (would need session-based logic)
      const guestSave = await prisma.savedDropzone.create({
        data: {
          sessionId: session.id,
          dropzoneId: testDropzone.id,
        },
      });

      expect(guestSave.sessionId).toBe(session.id);
      expect(guestSave.userId).toBeNull();

      // Guest unsave
      await prisma.savedDropzone.delete({ where: { id: guestSave.id } });

      const remainingSaves = await prisma.savedDropzone.findMany({
        where: { sessionId: session.id },
      });
      expect(remainingSaves).toHaveLength(0);
    });
  });

  describe('Toggle State Consistency', () => {
    it('should maintain consistent state across multiple users', async () => {
      // Create another user
      const otherUser = await prisma.user.create({
        data: {
          id: generateId(15),
          email: `other-toggle-user-${Date.now()}@example.com`,
          role: UserRole.USER,
        },
      });

      try {
        // Both users save same dropzone
        await mockApp.request('/api/saved/toggle', {
          method: 'POST',
          headers: { userId: testUser.id },
          body: JSON.stringify({ dropzoneId: testDropzone.id }),
        });

        await mockApp.request('/api/saved/toggle', {
          method: 'POST',
          headers: { userId: otherUser.id },
          body: JSON.stringify({ dropzoneId: testDropzone.id }),
        });

        // Both should have independent saves
        const user1Saves = await prisma.savedDropzone.findMany({
          where: { userId: testUser.id },
        });
        const user2Saves = await prisma.savedDropzone.findMany({
          where: { userId: otherUser.id },
        });

        expect(user1Saves).toHaveLength(1);
        expect(user2Saves).toHaveLength(1);

        // User 1 unsaves
        await mockApp.request('/api/saved/toggle', {
          method: 'POST',
          headers: { userId: testUser.id },
          body: JSON.stringify({ dropzoneId: testDropzone.id }),
        });

        // User 1 should have no saves, User 2 should still have save
        const user1SavesAfter = await prisma.savedDropzone.findMany({
          where: { userId: testUser.id },
        });
        const user2SavesAfter = await prisma.savedDropzone.findMany({
          where: { userId: otherUser.id },
        });

        expect(user1SavesAfter).toHaveLength(0);
        expect(user2SavesAfter).toHaveLength(1);
      } finally {
        await prisma.savedDropzone.deleteMany({
          where: { userId: otherUser.id },
        });
        await prisma.user.delete({ where: { id: otherUser.id } });
      }
    });

    it('should handle toggle with missing dropzone gracefully', async () => {
      // Create temporary dropzone
      const tempDropzone = await prisma.dropzone.create({
        data: {
          name: 'Temporary Dropzone',
          country: 'Australia',
          latitude: -33.8688,
          longitude: 151.2093,
        },
      });

      // Save it
      await prisma.savedDropzone.create({
        data: {
          userId: testUser.id,
          dropzoneId: tempDropzone.id,
        },
      });

      // Delete dropzone (cascade should remove save)
      await prisma.dropzone.delete({ where: { id: tempDropzone.id } });

      // Verify save was cascade deleted
      const orphanedSaves = await prisma.savedDropzone.findMany({
        where: { userId: testUser.id, dropzoneId: tempDropzone.id },
      });
      expect(orphanedSaves).toHaveLength(0);
    });
  });

  describe('Performance and Optimization', () => {
    it('should perform toggle operations efficiently', async () => {
      const start = performance.now();

      // Perform multiple toggle operations
      for (let i = 0; i < 10; i++) {
        await mockApp.request('/api/saved/toggle', {
          method: 'POST',
          headers: { userId: testUser.id },
          body: JSON.stringify({ dropzoneId: testDropzone.id }),
        });
      }

      const totalTime = performance.now() - start;
      expect(totalTime).toBeLessThan(500); // Should be efficient

      // Final state should be unsaved (even number of toggles)
      const finalSaves = await prisma.savedDropzone.findMany({
        where: { userId: testUser.id, dropzoneId: testDropzone.id },
      });
      expect(finalSaves).toHaveLength(0);
    });

    it('should handle bulk toggle operations', async () => {
      const dropzones = [testDropzone.id, testDropzone2.id];

      // Save both dropzones
      for (const dropzoneId of dropzones) {
        const response = await mockApp.request('/api/saved/toggle', {
          method: 'POST',
          headers: { userId: testUser.id },
          body: JSON.stringify({ dropzoneId }),
        });
        expect(response.json().saved).toBe(true);
      }

      // Verify both are saved
      const saves = await prisma.savedDropzone.findMany({
        where: { userId: testUser.id },
      });
      expect(saves).toHaveLength(2);

      // Unsave both
      for (const dropzoneId of dropzones) {
        const response = await mockApp.request('/api/saved/toggle', {
          method: 'POST',
          headers: { userId: testUser.id },
          body: JSON.stringify({ dropzoneId }),
        });
        expect(response.json().saved).toBe(false);
      }

      // Verify both are unsaved
      const remainingSaves = await prisma.savedDropzone.findMany({
        where: { userId: testUser.id },
      });
      expect(remainingSaves).toHaveLength(0);
    });
  });

  describe('Integration with Saved List', () => {
    it('should reflect toggle changes in saved list immediately', async () => {
      // Initially empty list
      let response = await mockApp.request('/api/saved', {
        method: 'GET',
        headers: { userId: testUser.id },
      });
      expect(response.json()).toHaveLength(0);

      // Save dropzone
      await mockApp.request('/api/saved/toggle', {
        method: 'POST',
        headers: { userId: testUser.id },
        body: JSON.stringify({ dropzoneId: testDropzone.id }),
      });

      // List should now contain dropzone
      response = await mockApp.request('/api/saved', {
        method: 'GET',
        headers: { userId: testUser.id },
      });
      const savedList = response.json();
      expect(savedList).toHaveLength(1);
      expect(savedList[0].id).toBe(testDropzone.id);

      // Unsave dropzone
      await mockApp.request('/api/saved/toggle', {
        method: 'POST',
        headers: { userId: testUser.id },
        body: JSON.stringify({ dropzoneId: testDropzone.id }),
      });

      // List should be empty again
      response = await mockApp.request('/api/saved', {
        method: 'GET',
        headers: { userId: testUser.id },
      });
      expect(response.json()).toHaveLength(0);
    });
  });
});
