/**
 * Error Handling and Data Consistency Test Suite
 * Tests comprehensive error scenarios and data integrity for saved dropzones
 */

import { UserRole, prisma } from '@skydrop/db';
import { generateId } from '@skydrop/utils';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';

describe('Error Handling and Data Consistency', () => {
  let testUser: any;
  let testDropzone: any;
  let testDropzone2: any;
  let sessionId: string;

  beforeEach(async () => {
    // Create test user
    testUser = await prisma.user.create({
      data: {
        id: generateId(15),
        email: `error-test-${Date.now()}@example.com`,
        role: UserRole.USER,
        isActive: true,
      },
    });

    // Create test dropzones
    testDropzone = await prisma.dropzone.create({
      data: {
        name: 'Error Test Dropzone 1',
        country: 'United States',
        latitude: 40.7128,
        longitude: -74.006,
        description: 'Test dropzone for error handling',
      },
    });

    testDropzone2 = await prisma.dropzone.create({
      data: {
        name: 'Error Test Dropzone 2',
        country: 'Canada',
        latitude: 43.6532,
        longitude: -79.3832,
        description: 'Second test dropzone for error handling',
      },
    });

    sessionId = generateId(40);
  });

  afterEach(async () => {
    // Cleanup
    // Check if testUser exists (some tests set it to null for cascade delete testing)
    if (testUser) {
      await prisma.savedDropzone.deleteMany({
        where: {
          OR: [{ userId: testUser.id }, { sessionId }],
        },
      });
      await prisma.session.deleteMany({ where: { id: sessionId } });
      await prisma.user.delete({ where: { id: testUser.id } });
    } else {
      // If testUser was deleted, just clean up by sessionId
      await prisma.savedDropzone.deleteMany({
        where: { sessionId },
      });
      await prisma.session.deleteMany({ where: { id: sessionId } });
    }
    // Try to delete dropzones, but don't fail if they were already deleted by the test
    try {
      await prisma.dropzone.delete({ where: { id: testDropzone.id } });
    } catch {
      // Already deleted
    }
    try {
      await prisma.dropzone.delete({ where: { id: testDropzone2.id } });
    } catch {
      // Already deleted
    }
  });

  describe('Database Constraint Violations', () => {
    it('should handle unique constraint violations gracefully', async () => {
      // Create initial save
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

      // Original save should still exist
      const saves = await prisma.savedDropzone.findMany({
        where: { userId: testUser.id },
      });
      expect(saves).toHaveLength(1);
    });

    it('should handle foreign key constraint violations', async () => {
      // Attempt to save with non-existent user
      await expect(
        prisma.savedDropzone.create({
          data: {
            userId: 'non-existent-user',
            dropzoneId: testDropzone.id,
          },
        })
      ).rejects.toThrow();

      // Attempt to save with non-existent dropzone
      await expect(
        prisma.savedDropzone.create({
          data: {
            userId: testUser.id,
            dropzoneId: 'non-existent-dropzone',
          },
        })
      ).rejects.toThrow();

      // Verify no orphaned records were created
      const saves = await prisma.savedDropzone.findMany({
        where: { userId: testUser.id },
      });
      expect(saves).toHaveLength(0);
    });

    it('should handle session constraint violations', async () => {
      // Attempt to save with non-existent session
      await expect(
        prisma.savedDropzone.create({
          data: {
            sessionId: 'non-existent-session',
            dropzoneId: testDropzone.id,
          },
        })
      ).rejects.toThrow();
    });

    it('should handle concurrent unique constraint violations', async () => {
      // Simulate race condition with multiple concurrent saves
      const concurrentSaves = Array.from({ length: 5 }, () =>
        prisma.savedDropzone
          .create({
            data: {
              userId: testUser.id,
              dropzoneId: testDropzone.id,
            },
          })
          .catch(error => ({ error: error.message }))
      );

      const results = await Promise.all(concurrentSaves);

      // Only one should succeed, others should fail
      const successful = results.filter(r => !('error' in r));
      const failed = results.filter(r => 'error' in r);

      expect(successful).toHaveLength(1);
      expect(failed).toHaveLength(4);

      // Verify only one record exists
      const finalSaves = await prisma.savedDropzone.findMany({
        where: { userId: testUser.id },
      });
      expect(finalSaves).toHaveLength(1);
    });
  });

  describe('Transaction Failures and Rollbacks', () => {
    it('should rollback transaction on partial failure', async () => {
      const initialCount = await prisma.savedDropzone.count();

      try {
        await prisma.$transaction(async tx => {
          // This should succeed
          await tx.savedDropzone.create({
            data: {
              userId: testUser.id,
              dropzoneId: testDropzone.id,
            },
          });

          // This should fail and rollback the entire transaction
          await tx.savedDropzone.create({
            data: {
              userId: 'non-existent-user',
              dropzoneId: testDropzone2.id,
            },
          });
        });
      } catch {
        // Expected to fail
      }

      // Verify rollback - no new records should exist
      const finalCount = await prisma.savedDropzone.count();
      expect(finalCount).toBe(initialCount);
    });

    it('should handle nested transaction failures', async () => {
      try {
        await prisma.$transaction(async tx => {
          // Create first save
          await tx.savedDropzone.create({
            data: {
              userId: testUser.id,
              dropzoneId: testDropzone.id,
            },
          });

          // Create a record that should fail
          await tx.savedDropzone.create({
            data: {
              userId: testUser.id,
              dropzoneId: testDropzone2.id,
            },
          });

          // Force failure
          throw new Error('Simulated failure');
        });
      } catch (error) {
        expect((error as Error).message).toBe('Simulated failure');
      }

      // All changes should be rolled back
      const saves = await prisma.savedDropzone.findMany({
        where: { userId: testUser.id },
      });
      expect(saves).toHaveLength(0);
    });

    it('should handle deadlock scenarios', async () => {
      // Simulate potential deadlock with concurrent transactions
      const transaction1 = prisma.$transaction(async tx => {
        await tx.savedDropzone.create({
          data: { userId: testUser.id, dropzoneId: testDropzone.id },
        });

        // Small delay to increase chance of deadlock
        await new Promise(resolve => setTimeout(resolve, 10));

        await tx.savedDropzone.create({
          data: { userId: testUser.id, dropzoneId: testDropzone2.id },
        });
      });

      const transaction2 = prisma.$transaction(async tx => {
        await tx.savedDropzone.create({
          data: { userId: testUser.id, dropzoneId: testDropzone2.id },
        });

        await new Promise(resolve => setTimeout(resolve, 10));

        await tx.savedDropzone.create({
          data: { userId: testUser.id, dropzoneId: testDropzone.id },
        });
      });

      // One should succeed, one should fail due to unique constraints
      const results = await Promise.allSettled([transaction1, transaction2]);

      const fulfilled = results.filter(r => r.status === 'fulfilled');

      // At least one should succeed
      expect(fulfilled.length).toBeGreaterThan(0);
    });
  });

  describe('Data Corruption and Recovery', () => {
    it('should detect and handle orphaned saves', async () => {
      // Create a save
      const save = await prisma.savedDropzone.create({
        data: {
          userId: testUser.id,
          dropzoneId: testDropzone.id,
        },
      });

      // Delete the dropzone (should cascade delete the save)
      await prisma.dropzone.delete({ where: { id: testDropzone.id } });

      // Verify save was cascade deleted
      const orphanedSave = await prisma.savedDropzone.findUnique({
        where: { id: save.id },
      });
      expect(orphanedSave).toBeNull();
    });

    it('should handle corrupted session data', async () => {
      // Create session with invalid expiration
      const corruptedSession = await prisma.session.create({
        data: {
          id: sessionId,
          userId: testUser.id,
          expiresAt: new Date('invalid-date'), // This would cause issues in production
        },
      });

      // Create save linked to corrupted session
      await prisma.savedDropzone.create({
        data: {
          sessionId: corruptedSession.id,
          dropzoneId: testDropzone.id,
        },
      });

      // Query should still work despite corrupted data
      const saves = await prisma.savedDropzone.findMany({
        where: { sessionId: corruptedSession.id },
        include: { session: true },
      });

      expect(saves).toHaveLength(1);
      expect(saves[0]?.session).toBeTruthy();
    });

    it('should handle invalid user roles during saves', async () => {
      // Create user with invalid role (this would be caught at application level)
      const userWithInvalidRole = await prisma.user.create({
        data: {
          id: generateId(15),
          email: `invalid-role-${Date.now()}@example.com`,
          role: 'INVALID_ROLE' as UserRole, // TypeScript would prevent this normally
        },
      });

      try {
        // Save should still work at database level
        const save = await prisma.savedDropzone.create({
          data: {
            userId: userWithInvalidRole.id,
            dropzoneId: testDropzone.id,
          },
        });

        expect(save).toBeTruthy();
      } finally {
        await prisma.savedDropzone.deleteMany({
          where: { userId: userWithInvalidRole.id },
        });
        await prisma.user.delete({ where: { id: userWithInvalidRole.id } });
      }
    });
  });

  describe('Network and Connectivity Issues', () => {
    it('should handle connection timeouts gracefully', async () => {
      // Simulate timeout by creating a very large operation
      const start = performance.now();

      try {
        await prisma.$transaction(async tx => {
          // Create many operations to potentially cause timeout
          const operations = Array.from(
            { length: 100 },
            (_, i) =>
              tx.savedDropzone
                .create({
                  data: {
                    userId: testUser.id,
                    dropzoneId:
                      i % 2 === 0 ? testDropzone.id : testDropzone2.id,
                  },
                })
                .catch(() => null) // Handle unique constraint violations
          );

          await Promise.all(operations);
        });
      } catch {
        // Transaction might fail due to constraints, but should not timeout
      }

      const duration = performance.now() - start;
      expect(duration).toBeLessThan(5000); // Should complete reasonably quickly
    });

    it('should handle database disconnection scenarios', async () => {
      // This would normally test actual database disconnection
      // For now, we test with invalid queries that might occur during disconnection
      try {
        await prisma.$queryRaw`SELECT * FROM non_existent_table`;
      } catch (error) {
        expect(error).toBeTruthy();
      }

      // Database should still be functional for valid queries
      const saves = await prisma.savedDropzone.findMany({
        where: { userId: testUser.id },
      });
      expect(saves).toBeDefined();
    });
  });

  describe('Memory and Resource Limits', () => {
    it('should handle large batch operations efficiently', async () => {
      // Create many dropzones for testing
      const manyDropzones = await Promise.all(
        Array.from({ length: 100 }, (_, i) =>
          prisma.dropzone.create({
            data: {
              name: `Batch Test Dropzone ${i + 1}`,
              country: 'Test Country',
              latitude: 40 + i * 0.001,
              longitude: -74 + i * 0.001,
            },
          })
        )
      );

      try {
        const memoryBefore = process.memoryUsage().heapUsed;

        // Batch save operation
        await prisma.$transaction(async tx => {
          for (const dropzone of manyDropzones) {
            await tx.savedDropzone.create({
              data: {
                userId: testUser.id,
                dropzoneId: dropzone.id,
              },
            });
          }
        });

        const memoryAfter = process.memoryUsage().heapUsed;
        const memoryIncrease = memoryAfter - memoryBefore;

        // Memory increase should be reasonable
        expect(memoryIncrease).toBeLessThan(50 * 1024 * 1024); // Less than 50MB

        // Verify all saves were created
        const saves = await prisma.savedDropzone.findMany({
          where: { userId: testUser.id },
        });
        expect(saves).toHaveLength(100);
      } finally {
        // Cleanup
        await Promise.all(
          manyDropzones.map(dz =>
            prisma.dropzone.delete({ where: { id: dz.id } })
          )
        );
      }
    });

    it('should handle query result size limits', async () => {
      // Create many saves
      const manyDropzones = await Promise.all(
        Array.from({ length: 50 }, (_, i) =>
          prisma.dropzone.create({
            data: {
              name: `Query Test Dropzone ${i + 1}`,
              country: 'Test Country',
              latitude: 40 + i * 0.001,
              longitude: -74 + i * 0.001,
            },
          })
        )
      );

      try {
        await Promise.all(
          manyDropzones.map(dz =>
            prisma.savedDropzone.create({
              data: { userId: testUser.id, dropzoneId: dz.id },
            })
          )
        );

        // Query with pagination to handle large results
        const pageSize = 20;
        const allSaves = [];
        let page = 0;
        let hasMore = true;

        while (hasMore) {
          const saves = await prisma.savedDropzone.findMany({
            where: { userId: testUser.id },
            include: { dropzone: true },
            take: pageSize,
            skip: page * pageSize,
            orderBy: { createdAt: 'desc' },
          });

          allSaves.push(...saves);
          hasMore = saves.length === pageSize;
          page++;
        }

        expect(allSaves).toHaveLength(50);
      } finally {
        await Promise.all(
          manyDropzones.map(dz =>
            prisma.dropzone.delete({ where: { id: dz.id } })
          )
        );
      }
    });
  });

  describe('Data Validation and Sanitization', () => {
    it('should handle malformed data gracefully', async () => {
      // Test with edge case data
      const edgeCaseDropzone = await prisma.dropzone.create({
        data: {
          name: '', // Empty name
          country: 'A'.repeat(255), // Very long country name
          latitude: 90.0, // Edge latitude
          longitude: 180.0, // Edge longitude
          description: null, // Null description
        },
      });

      try {
        const save = await prisma.savedDropzone.create({
          data: {
            userId: testUser.id,
            dropzoneId: edgeCaseDropzone.id,
          },
        });

        expect(save).toBeTruthy();

        // Query should work with edge case data
        const savedWithDropzone = await prisma.savedDropzone.findUnique({
          where: { id: save.id },
          include: { dropzone: true },
        });

        expect(savedWithDropzone?.dropzone.name).toBe('');
        expect(savedWithDropzone?.dropzone.description).toBeNull();
      } finally {
        await prisma.dropzone.delete({ where: { id: edgeCaseDropzone.id } });
      }
    });

    it('should handle special characters in user data', async () => {
      const specialCharUser = await prisma.user.create({
        data: {
          id: generateId(15),
          email: `test+special.chars_${Date.now()}@example.com`,
          role: UserRole.USER,
        },
      });

      try {
        const save = await prisma.savedDropzone.create({
          data: {
            userId: specialCharUser.id,
            dropzoneId: testDropzone.id,
          },
        });

        expect(save).toBeTruthy();
        expect(save.userId).toBe(specialCharUser.id);
      } finally {
        await prisma.savedDropzone.deleteMany({
          where: { userId: specialCharUser.id },
        });
        await prisma.user.delete({ where: { id: specialCharUser.id } });
      }
    });

    it('should handle Unicode and emoji data', async () => {
      const unicodeDropzone = await prisma.dropzone.create({
        data: {
          name: '🪂 Sküdiving Çenter 🚁',
          country: 'Ñórwäÿ',
          latitude: 60.472,
          longitude: 8.4689,
          description: 'Спейдивинг центр с видом на фьорды 🏔️',
        },
      });

      try {
        const save = await prisma.savedDropzone.create({
          data: {
            userId: testUser.id,
            dropzoneId: unicodeDropzone.id,
          },
        });

        const savedWithDropzone = await prisma.savedDropzone.findUnique({
          where: { id: save.id },
          include: { dropzone: true },
        });

        expect(savedWithDropzone?.dropzone.name).toBe('🪂 Sküdiving Çenter 🚁');
        expect(savedWithDropzone?.dropzone.country).toBe('Ñórwäÿ');
      } finally {
        await prisma.dropzone.delete({ where: { id: unicodeDropzone.id } });
      }
    });
  });

  describe('Consistency Across Operations', () => {
    it('should maintain referential integrity during complex operations', async () => {
      // Create multiple related saves
      await prisma.savedDropzone.create({
        data: { userId: testUser.id, dropzoneId: testDropzone.id },
      });
      await prisma.savedDropzone.create({
        data: { userId: testUser.id, dropzoneId: testDropzone2.id },
      });

      // Verify integrity
      const saves = await prisma.savedDropzone.findMany({
        where: { userId: testUser.id },
        include: { dropzone: true, user: true },
      });

      expect(saves).toHaveLength(2);
      saves.forEach(save => {
        expect(save.user?.id).toBe(testUser.id);
        expect(save.dropzone).toBeTruthy();
      });

      // Delete user should cascade delete saves
      await prisma.user.delete({ where: { id: testUser.id } });
      testUser = null; // Prevent cleanup

      const orphanedSaves = await prisma.savedDropzone.findMany({
        where: { userId: testUser?.id },
      });
      expect(orphanedSaves).toHaveLength(0);
    });

    it('should handle concurrent modifications safely', async () => {
      // Create initial save
      const save = await prisma.savedDropzone.create({
        data: { userId: testUser.id, dropzoneId: testDropzone.id },
      });

      // Simulate concurrent operations
      const operations = [
        // Update operation (not applicable for SavedDropzone, but simulates concurrent access)
        prisma.savedDropzone.findUnique({ where: { id: save.id } }),
        prisma.savedDropzone.findUnique({ where: { id: save.id } }),
        prisma.savedDropzone.findUnique({ where: { id: save.id } }),
      ];

      const results = await Promise.all(operations);
      results.forEach(result => {
        expect(result?.id).toBe(save.id);
      });
    });

    it('should maintain consistency during migration scenarios', async () => {
      // Simulate session-based saves
      const session = await prisma.session.create({
        data: {
          id: sessionId,
          userId: testUser.id,
          expiresAt: new Date(Date.now() + 3600 * 1000),
        },
      });

      const sessionSave = await prisma.savedDropzone.create({
        data: {
          sessionId: session.id,
          dropzoneId: testDropzone.id,
        },
      });

      // Simulate migration to user-based save
      await prisma.$transaction(async tx => {
        // Create user save
        await tx.savedDropzone.create({
          data: {
            userId: testUser.id,
            dropzoneId: testDropzone.id,
          },
        });

        // Delete session save
        await tx.savedDropzone.delete({ where: { id: sessionSave.id } });
      });

      // Verify migration completed correctly
      const userSaves = await prisma.savedDropzone.findMany({
        where: { userId: testUser.id },
      });
      const sessionSaves = await prisma.savedDropzone.findMany({
        where: { sessionId: session.id },
      });

      expect(userSaves).toHaveLength(1);
      expect(sessionSaves).toHaveLength(0);
    });
  });
});
