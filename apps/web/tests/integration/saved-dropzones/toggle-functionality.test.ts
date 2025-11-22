/**
 * Session to User Migration Test Suite
 * Tests migration of guest saved dropzones when user registers or logs in
 */

import { UserRole, prisma } from '@skydrop/db';
import { generateId } from '@skydrop/utils';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';

describe('Session to User Migration', () => {
  let testDropzone: any;
  let testDropzone2: any;
  let testDropzone3: any;
  let sessionId: string;

  beforeEach(async () => {
    // Create test dropzones
    testDropzone = await prisma.dropzone.create({
      data: {
        name: 'Migration Test Dropzone 1',
        country: 'United States',
        latitude: 40.7128,
        longitude: -74.006,
        description: 'First test dropzone for migration testing',
      },
    });

    testDropzone2 = await prisma.dropzone.create({
      data: {
        name: 'Migration Test Dropzone 2',
        country: 'Canada',
        latitude: 43.6532,
        longitude: -79.3832,
        description: 'Second test dropzone for migration testing',
      },
    });

    testDropzone3 = await prisma.dropzone.create({
      data: {
        name: 'Migration Test Dropzone 3',
        country: 'United Kingdom',
        latitude: 51.5074,
        longitude: -0.1278,
        description: 'Third test dropzone for migration testing',
      },
    });

    sessionId = generateId(40);
  });

  afterEach(async () => {
    // Cleanup in proper order - use try/catch to avoid errors if records don't exist
    try {
      const dropzoneIds = [
        testDropzone?.id,
        testDropzone2?.id,
        testDropzone3?.id,
      ].filter(Boolean);

      await prisma.savedDropzone.deleteMany({
        where: {
          OR: [
            { sessionId },
            { dropzoneId: { in: dropzoneIds } },
          ],
        },
      });
    } catch (_e) { /* ignore */ }

    try {
      await prisma.session.deleteMany({ where: { id: sessionId } });
    } catch (_e) { /* ignore */ }

    try {
      await prisma.user.deleteMany({
        where: { email: { contains: 'migration-test' } },
      });
    } catch (_e) { /* ignore */ }

    try {
      const dropzoneIds = [
        testDropzone?.id,
        testDropzone2?.id,
        testDropzone3?.id,
      ].filter(Boolean);

      if (dropzoneIds.length > 0) {
        await prisma.dropzone.deleteMany({ where: { id: { in: dropzoneIds } } });
      }
    } catch (_e) { /* ignore */ }
  });

  describe('Basic Migration Scenarios', () => {
    it('should migrate single saved dropzone from session to user', async () => {
      // Step 1: Guest user saves dropzone to session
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

      // Step 2: User registers/logs in
      const user = await prisma.user.create({
        data: {
          id: generateId(15),
          email: `migration-test-${Date.now()}@example.com`,
          role: UserRole.USER,
        },
      });

      // Step 3: Simulate migration process
      // First, find session saves
      const sessionSaves = await prisma.savedDropzone.findMany({
        where: { sessionId: session.id },
      });

      // Migrate each save to user
      for (const save of sessionSaves) {
        // Check if user already has this dropzone saved
        const existingUserSave = await prisma.savedDropzone.findUnique({
          where: {
            userId_dropzoneId: {
              userId: user.id,
              dropzoneId: save.dropzoneId,
            },
          },
        });

        if (!existingUserSave) {
          // Create user save
          await prisma.savedDropzone.create({
            data: {
              userId: user.id,
              dropzoneId: save.dropzoneId,
            },
          });
        }

        // Delete session save
        await prisma.savedDropzone.delete({ where: { id: save.id } });
      }

      // Step 4: Verify migration
      const userSaves = await prisma.savedDropzone.findMany({
        where: { userId: user.id },
        include: { dropzone: true },
      });

      const remainingSessionSaves = await prisma.savedDropzone.findMany({
        where: { sessionId: session.id },
      });

      expect(userSaves).toHaveLength(1);
      expect(userSaves[0]?.dropzone.name).toBe('Migration Test Dropzone 1');
      expect(userSaves[0]?.userId).toBe(user.id);
      expect(userSaves[0]?.sessionId).toBeNull();
      expect(remainingSessionSaves).toHaveLength(0);
    });

    it('should migrate multiple saved dropzones from session to user', async () => {
      // Step 1: Guest user saves multiple dropzones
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

      await prisma.savedDropzone.create({
        data: {
          sessionId: session.id,
          dropzoneId: testDropzone2.id,
        },
      });

      await prisma.savedDropzone.create({
        data: {
          sessionId: session.id,
          dropzoneId: testDropzone3.id,
        },
      });

      // Step 2: User registers
      const user = await prisma.user.create({
        data: {
          id: generateId(15),
          email: `migration-test-multiple-${Date.now()}@example.com`,
          role: UserRole.USER,
        },
      });

      // Step 3: Perform migration
      const sessionSaves = await prisma.savedDropzone.findMany({
        where: { sessionId: session.id },
      });

      expect(sessionSaves).toHaveLength(3);

      await prisma.$transaction(async tx => {
        for (const save of sessionSaves) {
          // Create user save
          await tx.savedDropzone.create({
            data: {
              userId: user.id,
              dropzoneId: save.dropzoneId,
            },
          });

          // Delete session save
          await tx.savedDropzone.delete({ where: { id: save.id } });
        }
      });

      // Step 4: Verify migration
      const userSaves = await prisma.savedDropzone.findMany({
        where: { userId: user.id },
        include: { dropzone: true },
        orderBy: { createdAt: 'asc' },
      });

      expect(userSaves).toHaveLength(3);
      expect(userSaves.map(s => s.dropzone.name)).toEqual([
        'Migration Test Dropzone 1',
        'Migration Test Dropzone 2',
        'Migration Test Dropzone 3',
      ]);
    });
  });

  describe('Migration with Conflicts', () => {
    it('should handle migration when user already has some dropzones saved', async () => {
      // Step 1: Create user with existing saves
      const user = await prisma.user.create({
        data: {
          id: generateId(15),
          email: `migration-conflict-test-${Date.now()}@example.com`,
          role: UserRole.USER,
        },
      });

      // User already has dropzone2 saved
      await prisma.savedDropzone.create({
        data: {
          userId: user.id,
          dropzoneId: testDropzone2.id,
        },
      });

      // Step 2: Guest session has overlapping and new saves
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
          dropzoneId: testDropzone.id, // New
        },
      });

      await prisma.savedDropzone.create({
        data: {
          sessionId: session.id,
          dropzoneId: testDropzone2.id, // Duplicate
        },
      });

      await prisma.savedDropzone.create({
        data: {
          sessionId: session.id,
          dropzoneId: testDropzone3.id, // New
        },
      });

      // Step 3: Perform migration with conflict handling
      const sessionSaves = await prisma.savedDropzone.findMany({
        where: { sessionId: session.id },
      });

      let migratedCount = 0;
      let conflictCount = 0;

      await prisma.$transaction(async tx => {
        for (const save of sessionSaves) {
          try {
            // Try to create user save
            await tx.savedDropzone.create({
              data: {
                userId: user.id,
                dropzoneId: save.dropzoneId,
              },
            });
            migratedCount++;
          } catch {
            // Handle unique constraint violation (conflict)
            conflictCount++;
          }

          // Always delete session save
          await tx.savedDropzone.delete({ where: { id: save.id } });
        }
      });

      // Step 4: Verify migration results
      const userSaves = await prisma.savedDropzone.findMany({
        where: { userId: user.id },
        include: { dropzone: true },
        orderBy: { createdAt: 'asc' },
      });

      expect(userSaves).toHaveLength(3); // Original 1 + 2 new
      expect(migratedCount).toBe(2); // Only new ones migrated
      expect(conflictCount).toBe(1); // One conflict with existing save
    });

    it('should handle migration when session save references deleted dropzone', async () => {
      // Step 1: Create session save
      const session = await prisma.session.create({
        data: {
          id: sessionId,
          expiresAt: new Date(Date.now() + 3600 * 1000),
          userId: 'guest-user-id',
        },
      });

      const tempDropzone = await prisma.dropzone.create({
        data: {
          name: 'Temporary Dropzone',
          country: 'Germany',
          latitude: 52.52,
          longitude: 13.405,
        },
      });

      await prisma.savedDropzone.create({
        data: {
          sessionId: session.id,
          dropzoneId: testDropzone.id, // Valid
        },
      });

      await prisma.savedDropzone.create({
        data: {
          sessionId: session.id,
          dropzoneId: tempDropzone.id, // Will be deleted
        },
      });

      // Step 2: Delete dropzone (simulating real-world scenario)
      await prisma.dropzone.deleteMany({ where: { id: tempDropzone.id } });

      // Step 3: Create user for migration
      const user = await prisma.user.create({
        data: {
          id: generateId(15),
          email: `migration-deleted-dz-${Date.now()}@example.com`,
          role: UserRole.USER,
        },
      });

      // Step 4: Attempt migration (should handle missing dropzone gracefully)
      const sessionSaves = await prisma.savedDropzone.findMany({
        where: { sessionId: session.id },
      });

      // After cascade delete, should only have valid save
      expect(sessionSaves).toHaveLength(1);
      expect(sessionSaves[0]?.dropzoneId).toBe(testDropzone.id);

      // Complete migration
      for (const save of sessionSaves) {
        await prisma.savedDropzone.create({
          data: {
            userId: user.id,
            dropzoneId: save.dropzoneId,
          },
        });
        await prisma.savedDropzone.delete({ where: { id: save.id } });
      }

      // Verify only valid dropzone was migrated
      const userSaves = await prisma.savedDropzone.findMany({
        where: { userId: user.id },
        include: { dropzone: true },
      });

      expect(userSaves).toHaveLength(1);
      expect(userSaves[0]?.dropzone.name).toBe('Migration Test Dropzone 1');
    });
  });

  describe('Migration Performance and Error Handling', () => {
    it('should perform migration atomically using transactions', async () => {
      const session = await prisma.session.create({
        data: {
          id: sessionId,
          expiresAt: new Date(Date.now() + 3600 * 1000),
          userId: 'guest-user-id',
        },
      });

      // Create session saves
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

      const user = await prisma.user.create({
        data: {
          id: generateId(15),
          email: `migration-atomic-${Date.now()}@example.com`,
          role: UserRole.USER,
        },
      });

      // Perform atomic migration
      const migrationResult = await prisma.$transaction(async tx => {
        const sessionSaves = await tx.savedDropzone.findMany({
          where: { sessionId: session.id },
        });

        const migrations = [];
        for (const save of sessionSaves) {
          // Create user save
          const userSave = await tx.savedDropzone.create({
            data: {
              userId: user.id,
              dropzoneId: save.dropzoneId,
            },
          });
          migrations.push(userSave);

          // Delete session save
          await tx.savedDropzone.delete({ where: { id: save.id } });
        }

        return migrations;
      });

      expect(migrationResult).toHaveLength(2);

      // Verify no session saves remain
      const remainingSessionSaves = await prisma.savedDropzone.findMany({
        where: { sessionId: session.id },
      });
      expect(remainingSessionSaves).toHaveLength(0);

      // Verify user saves exist
      const userSaves = await prisma.savedDropzone.findMany({
        where: { userId: user.id },
      });
      expect(userSaves).toHaveLength(2);
    });

    it('should handle migration when user is deleted during process', async () => {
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

      const user = await prisma.user.create({
        data: {
          id: generateId(15),
          email: `migration-user-deleted-${Date.now()}@example.com`,
          role: UserRole.USER,
        },
      });

      // Simulate user deletion during migration
      await prisma.user.delete({ where: { id: user.id } });

      // Migration should fail gracefully
      const sessionSaves = await prisma.savedDropzone.findMany({
        where: { sessionId: session.id },
      });

      await expect(
        prisma.savedDropzone.create({
          data: {
            userId: user.id,
            dropzoneId: sessionSaves[0]?.dropzoneId!,
          },
        })
      ).rejects.toThrow();

      // Session saves should still exist since migration failed
      const remainingSessionSaves = await prisma.savedDropzone.findMany({
        where: { sessionId: session.id },
      });
      expect(remainingSessionSaves).toHaveLength(1);
    });

    it('should efficiently migrate large numbers of session saves', async () => {
      // Create many dropzones for performance testing
      const manyDropzones = await Promise.all(
        Array.from({ length: 20 }, (_, i) =>
          prisma.dropzone.create({
            data: {
              name: `Performance Migration Dropzone ${i + 1}`,
              country: 'United States',
              latitude: 40 + i * 0.01,
              longitude: -74 + i * 0.01,
            },
          })
        )
      );

      try {
        const session = await prisma.session.create({
          data: {
            id: sessionId,
            expiresAt: new Date(Date.now() + 3600 * 1000),
            userId: 'guest-user-id',
          },
        });

        // Create many session saves
        await Promise.all(
          manyDropzones.map(dz =>
            prisma.savedDropzone.create({
              data: {
                sessionId: session.id,
                dropzoneId: dz.id,
              },
            })
          )
        );

        const user = await prisma.user.create({
          data: {
            id: generateId(15),
            email: `migration-performance-${Date.now()}@example.com`,
            role: UserRole.USER,
          },
        });

        // Time the migration
        const start = performance.now();
        await prisma.$transaction(async tx => {
          const sessionSaves = await tx.savedDropzone.findMany({
            where: { sessionId: session.id },
          });

          for (const save of sessionSaves) {
            await tx.savedDropzone.create({
              data: {
                userId: user.id,
                dropzoneId: save.dropzoneId,
              },
            });
            await tx.savedDropzone.delete({ where: { id: save.id } });
          }
        });
        const migrationTime = performance.now() - start;

        expect(migrationTime).toBeLessThan(1000); // Should complete in reasonable time

        // Verify migration completed
        const userSaves = await prisma.savedDropzone.findMany({
          where: { userId: user.id },
        });
        expect(userSaves).toHaveLength(20);
      } finally {
        // Cleanup performance test dropzones
        try {
          if (manyDropzones?.length) {
            await prisma.dropzone.deleteMany({
              where: { id: { in: manyDropzones.map(dz => dz.id) } },
            });
          }
        } catch (_e) { /* ignore cleanup errors */ }
      }
    });
  });

  describe('Session Cleanup After Migration', () => {
    it('should clean up empty session after migration', async () => {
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

      const user = await prisma.user.create({
        data: {
          id: generateId(15),
          email: `migration-cleanup-${Date.now()}@example.com`,
          role: UserRole.USER,
        },
      });

      // Perform migration
      const sessionSaves = await prisma.savedDropzone.findMany({
        where: { sessionId: session.id },
      });

      for (const save of sessionSaves) {
        await prisma.savedDropzone.create({
          data: {
            userId: user.id,
            dropzoneId: save.dropzoneId,
          },
        });
        await prisma.savedDropzone.delete({ where: { id: save.id } });
      }

      // Check if session has any remaining data
      const remainingSaves = await prisma.savedDropzone.findMany({
        where: { sessionId: session.id },
      });

      // If no remaining saves, session could be cleaned up
      if (remainingSaves.length === 0) {
        await prisma.session.delete({ where: { id: session.id } });

        const deletedSession = await prisma.session.findUnique({
          where: { id: session.id },
        });
        expect(deletedSession).toBeNull();
      }
    });
  });
});
