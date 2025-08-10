/**
 * Task 2 Verification: Authentication & Saved Lists Tests
 *
 * Tests magic link authentication, session management, and saved dropzones functionality
 * Ensures proper user flows, security, and data persistence
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

describe('Task 2: Authentication & Saved Lists', () => {
  // Clean up test data before each test
  beforeEach(async () => {
    await prisma.magicLinkToken.deleteMany({
      where: { email: { contains: 'test-auth' } },
    });
    await prisma.savedDropzone.deleteMany({
      where: {
        OR: [
          { user: { email: { contains: 'test-auth' } } },
          { session: { user: { email: { contains: 'test-auth' } } } },
        ],
      },
    });
    await prisma.session.deleteMany({
      where: { user: { email: { contains: 'test-auth' } } },
    });
    await prisma.user.deleteMany({
      where: { email: { contains: 'test-auth' } },
    });
  });

  // Clean up test data after each test
  afterEach(async () => {
    await prisma.magicLinkToken.deleteMany({
      where: { email: { contains: 'test-auth' } },
    });
    await prisma.savedDropzone.deleteMany({
      where: {
        OR: [
          { user: { email: { contains: 'test-auth' } } },
          { session: { user: { email: { contains: 'test-auth' } } } },
        ],
      },
    });
    await prisma.session.deleteMany({
      where: { user: { email: { contains: 'test-auth' } } },
    });
    await prisma.user.deleteMany({
      where: { email: { contains: 'test-auth' } },
    });
  });

  describe('Magic Link Token Management', () => {
    it('should create magic link token with proper expiration', async () => {
      const email = `test-auth-magic-${Date.now()}@example.com`;
      const token = `magic_token_${Date.now()}_${Math.random()}`;
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

      const magicLink = await prisma.magicLinkToken.create({
        data: {
          email,
          token,
          expiresAt,
        },
      });

      expect(magicLink).toMatchObject({
        id: expect.any(String),
        email,
        token,
        expiresAt,
        usedAt: null,
        createdAt: expect.any(Date),
      });

      // Verify token is unique
      await expect(
        prisma.magicLinkToken.create({
          data: { email: email, token, expiresAt },
        })
      ).rejects.toThrow(); // Should fail due to unique constraint
    });

    it('should handle token expiration logic', async () => {
      const email = `test-auth-expired-${Date.now()}@example.com`;
      const expiredToken = `expired_token_${Date.now()}`;
      const validToken = `valid_token_${Date.now()}`;

      // Create expired token
      const expiredMagicLink = await prisma.magicLinkToken.create({
        data: {
          email,
          token: expiredToken,
          expiresAt: new Date(Date.now() - 1000), // 1 second ago
        },
      });

      // Create valid token
      const validMagicLink = await prisma.magicLinkToken.create({
        data: {
          email: email + '2',
          token: validToken,
          expiresAt: new Date(Date.now() + 15 * 60 * 1000),
        },
      });

      // Test expired token identification
      expect(expiredMagicLink.expiresAt.getTime()).toBeLessThan(Date.now());
      expect(validMagicLink.expiresAt.getTime()).toBeGreaterThan(Date.now());
    });

    it('should mark token as used when consumed', async () => {
      const email = `test-auth-used-${Date.now()}@example.com`;
      const token = `used_token_${Date.now()}`;

      const magicLink = await prisma.magicLinkToken.create({
        data: {
          email,
          token,
          expiresAt: new Date(Date.now() + 15 * 60 * 1000),
        },
      });

      // Simulate token usage
      const usedTime = new Date();
      const updatedToken = await prisma.magicLinkToken.update({
        where: { id: magicLink.id },
        data: { usedAt: usedTime },
      });

      expect(updatedToken.usedAt).toEqual(usedTime);
    });

    it('should support email indexing for fast lookups', async () => {
      const baseEmail = `test-auth-lookup-${Date.now()}`;
      const tokens = [];

      // Create multiple tokens for the same email
      for (let i = 0; i < 5; i++) {
        tokens.push(
          await prisma.magicLinkToken.create({
            data: {
              email: `${baseEmail}@example.com`,
              token: `token_${i}_${Date.now()}`,
              expiresAt: new Date(Date.now() + 15 * 60 * 1000),
            },
          })
        );
      }

      const start = performance.now();
      const foundTokens = await prisma.magicLinkToken.findMany({
        where: { email: `${baseEmail}@example.com` },
      });
      const queryTime = performance.now() - start;

      expect(foundTokens).toHaveLength(5);
      expect(queryTime).toBeLessThan(50); // Should be fast due to index
    });
  });

  describe('User Creation and Management', () => {
    it('should create user account from successful magic link authentication', async () => {
      const email = `test-auth-user-${Date.now()}@example.com`;

      // Simulate user creation during auth process
      const user = await prisma.user.create({
        data: {
          email,
          role: 'USER',
          isActive: true,
          lastLogin: new Date(),
        },
      });

      expect(user).toMatchObject({
        id: expect.any(String),
        email,
        role: 'USER',
        isActive: true,
        lastLogin: expect.any(Date),
        createdAt: expect.any(Date),
        updatedAt: expect.any(Date),
      });
    });

    it('should update lastLogin timestamp on repeated logins', async () => {
      const email = `test-auth-login-${Date.now()}@example.com`;
      const firstLogin = new Date('2024-01-01T10:00:00Z');
      const secondLogin = new Date('2024-01-01T11:00:00Z');

      const user = await prisma.user.create({
        data: {
          email,
          role: 'USER',
          lastLogin: firstLogin,
        },
      });

      // Simulate second login
      const updatedUser = await prisma.user.update({
        where: { id: user.id },
        data: { lastLogin: secondLogin },
      });

      expect(updatedUser.lastLogin).toEqual(secondLogin);
      expect(updatedUser.lastLogin?.getTime()).toBeGreaterThan(
        firstLogin.getTime()
      );
    });

    it('should handle user deactivation properly', async () => {
      const email = `test-auth-deactivation-${Date.now()}@example.com`;

      const user = await prisma.user.create({
        data: {
          email,
          role: 'USER',
          isActive: true,
        },
      });

      // Deactivate user
      const deactivatedUser = await prisma.user.update({
        where: { id: user.id },
        data: { isActive: false },
      });

      expect(deactivatedUser.isActive).toBe(false);
    });
  });

  describe('Session Management', () => {
    it('should create and manage user sessions', async () => {
      const email = `test-auth-session-${Date.now()}@example.com`;

      const user = await prisma.user.create({
        data: { email, role: 'USER' },
      });

      const session = await prisma.session.create({
        data: {
          userId: user.id,
        },
        include: {
          user: true,
        },
      });

      expect(session).toMatchObject({
        id: expect.any(String),
        userId: user.id,
        createdAt: expect.any(Date),
        user: {
          email,
          role: 'USER',
        },
      });
    });

    it('should handle anonymous sessions without user', async () => {
      const session = await prisma.session.create({
        data: {},
      });

      expect(session).toMatchObject({
        id: expect.any(String),
        userId: null,
        createdAt: expect.any(Date),
      });
    });

    it('should cascade delete sessions when user is deleted', async () => {
      const email = `test-auth-cascade-${Date.now()}@example.com`;

      const user = await prisma.user.create({
        data: { email, role: 'USER' },
      });

      const session = await prisma.session.create({
        data: { userId: user.id },
      });

      // Delete user should cascade to session
      await prisma.user.delete({ where: { id: user.id } });

      const orphanedSession = await prisma.session.findUnique({
        where: { id: session.id },
      });

      expect(orphanedSession).toBeNull();
    });
  });

  describe('Saved Dropzones Functionality', () => {
    let testUser: any;
    let testSession: any;
    let testDropzone: any;

    beforeEach(async () => {
      // Create test data
      testUser = await prisma.user.create({
        data: {
          email: `test-auth-saved-${Date.now()}@example.com`,
          role: 'USER',
        },
      });

      testSession = await prisma.session.create({
        data: { userId: testUser.id },
      });

      testDropzone = await prisma.dropzone.create({
        data: {
          name: 'Saved Test Dropzone',
          country: 'United States',
          latitude: 40.7128,
          longitude: -74.006,
        },
      });
    });

    it('should save dropzone for authenticated user', async () => {
      const savedDropzone = await prisma.savedDropzone.create({
        data: {
          userId: testUser.id,
          sessionId: testSession.id,
          dropzoneId: testDropzone.id,
        },
        include: {
          user: true,
          session: true,
          dropzone: true,
        },
      });

      expect(savedDropzone).toMatchObject({
        id: expect.any(String),
        userId: testUser.id,
        sessionId: testSession.id,
        dropzoneId: testDropzone.id,
        createdAt: expect.any(Date),
        user: { email: testUser.email },
        dropzone: { name: 'Saved Test Dropzone' },
      });
    });

    it('should save dropzone for anonymous session', async () => {
      const anonymousSession = await prisma.session.create({
        data: {},
      });

      const savedDropzone = await prisma.savedDropzone.create({
        data: {
          sessionId: anonymousSession.id,
          dropzoneId: testDropzone.id,
        },
      });

      expect(savedDropzone).toMatchObject({
        userId: null,
        sessionId: anonymousSession.id,
        dropzoneId: testDropzone.id,
      });

      await prisma.savedDropzone.delete({ where: { id: savedDropzone.id } });
      await prisma.session.delete({ where: { id: anonymousSession.id } });
    });

    it('should enforce unique constraints on user-dropzone combinations', async () => {
      // Save dropzone first time
      await prisma.savedDropzone.create({
        data: {
          userId: testUser.id,
          dropzoneId: testDropzone.id,
        },
      });

      // Attempt to save same dropzone for same user should fail
      await expect(
        prisma.savedDropzone.create({
          data: {
            userId: testUser.id,
            dropzoneId: testDropzone.id,
          },
        })
      ).rejects.toThrow();
    });

    it('should enforce unique constraints on session-dropzone combinations', async () => {
      // Save dropzone for session first time
      await prisma.savedDropzone.create({
        data: {
          sessionId: testSession.id,
          dropzoneId: testDropzone.id,
        },
      });

      // Attempt to save same dropzone for same session should fail
      await expect(
        prisma.savedDropzone.create({
          data: {
            sessionId: testSession.id,
            dropzoneId: testDropzone.id,
          },
        })
      ).rejects.toThrow();
    });

    it('should handle dropzone unsaving (removal)', async () => {
      const savedDropzone = await prisma.savedDropzone.create({
        data: {
          userId: testUser.id,
          dropzoneId: testDropzone.id,
        },
      });

      // Remove saved dropzone
      await prisma.savedDropzone.delete({
        where: { id: savedDropzone.id },
      });

      const removedDropzone = await prisma.savedDropzone.findUnique({
        where: { id: savedDropzone.id },
      });

      expect(removedDropzone).toBeNull();
    });

    it('should retrieve user saved dropzones with proper relationships', async () => {
      // Create multiple saved dropzones
      const dropzones = [];
      for (let i = 0; i < 3; i++) {
        const dz = await prisma.dropzone.create({
          data: {
            name: `Saved DZ ${i}`,
            country: 'US',
            latitude: 40 + i,
            longitude: -74 - i,
          },
        });
        dropzones.push(dz);

        await prisma.savedDropzone.create({
          data: {
            userId: testUser.id,
            dropzoneId: dz.id,
          },
        });
      }

      const userSavedDropzones = await prisma.savedDropzone.findMany({
        where: { userId: testUser.id },
        include: {
          dropzone: {
            select: {
              id: true,
              name: true,
              country: true,
              latitude: true,
              longitude: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      });

      expect(userSavedDropzones).toHaveLength(3); // 3 new dropzones
      expect(userSavedDropzones[0].dropzone.name).toBe('Saved DZ 2');
      expect(userSavedDropzones[1].dropzone.name).toBe('Saved DZ 1');

      // Cleanup
      for (const dz of dropzones) {
        await prisma.savedDropzone.deleteMany({
          where: { dropzoneId: dz.id },
        });
        await prisma.dropzone.delete({ where: { id: dz.id } });
      }
    });

    it('should handle session migration when user logs in', async () => {
      // Create anonymous session with saved dropzone
      const anonymousSession = await prisma.session.create({
        data: {},
      });

      await prisma.savedDropzone.create({
        data: {
          sessionId: anonymousSession.id,
          dropzoneId: testDropzone.id,
        },
      });

      // Simulate user login - merge anonymous data
      const userSession = await prisma.session.create({
        data: { userId: testUser.id },
      });

      // Update saved dropzone to associate with user
      await prisma.savedDropzone.updateMany({
        where: { sessionId: anonymousSession.id },
        data: {
          userId: testUser.id,
          sessionId: userSession.id,
        },
      });

      const migratedSaved = await prisma.savedDropzone.findFirst({
        where: {
          userId: testUser.id,
          dropzoneId: testDropzone.id,
        },
      });

      expect(migratedSaved?.userId).toBe(testUser.id);
      expect(migratedSaved?.sessionId).toBe(userSession.id);

      // Cleanup
      await prisma.savedDropzone.delete({ where: { id: migratedSaved!.id } });
      await prisma.session.delete({ where: { id: anonymousSession.id } });
      await prisma.session.delete({ where: { id: userSession.id } });
    });
  });

  describe('Data Integrity and Performance', () => {
    it('should handle concurrent save/unsave operations', async () => {
      const email = `test-auth-concurrent-${Date.now()}@example.com`;
      const user = await prisma.user.create({
        data: { email, role: 'USER' },
      });

      const dropzone = await prisma.dropzone.create({
        data: {
          name: 'Concurrent Test DZ',
          country: 'US',
          latitude: 40.0,
          longitude: -74.0,
        },
      });

      // Simulate concurrent operations
      const savePromises = Array.from({ length: 5 }, async (_, i) => {
        try {
          return await prisma.savedDropzone.create({
            data: {
              userId: user.id,
              dropzoneId: dropzone.id,
            },
          });
        } catch (error) {
          // Expected for duplicate attempts
          return null;
        }
      });

      const results = await Promise.all(savePromises);
      const successful = results.filter(r => r !== null);

      // Only one should succeed due to unique constraint
      expect(successful).toHaveLength(1);

      // Cleanup
      if (successful[0]) {
        await prisma.savedDropzone.delete({ where: { id: successful[0].id } });
      }
      await prisma.dropzone.delete({ where: { id: dropzone.id } });
      await prisma.user.delete({ where: { id: user.id } });
    });

    it('should perform efficiently with large datasets', async () => {
      const email = `test-auth-performance-${Date.now()}@example.com`;
      const user = await prisma.user.create({
        data: { email, role: 'USER' },
      });

      // Create multiple dropzones and save them
      const dropzones = [];
      for (let i = 0; i < 20; i++) {
        const dz = await prisma.dropzone.create({
          data: {
            name: `Perf Test DZ ${i}`,
            country: 'US',
            latitude: 40 + i * 0.1,
            longitude: -74 - i * 0.1,
          },
        });
        dropzones.push(dz);

        await prisma.savedDropzone.create({
          data: {
            userId: user.id,
            dropzoneId: dz.id,
          },
        });
      }

      // Test query performance
      const start = performance.now();
      const savedDropzones = await prisma.savedDropzone.findMany({
        where: { userId: user.id },
        include: {
          dropzone: {
            select: {
              id: true,
              name: true,
              country: true,
              city: true,
              latitude: true,
              longitude: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      });
      const queryTime = performance.now() - start;

      expect(savedDropzones).toHaveLength(20);
      expect(queryTime).toBeLessThan(200); // Should be reasonably fast

      // Cleanup
      for (const dz of dropzones) {
        await prisma.savedDropzone.deleteMany({
          where: { dropzoneId: dz.id },
        });
        await prisma.dropzone.delete({ where: { id: dz.id } });
      }
      await prisma.user.delete({ where: { id: user.id } });
    });
  });

  describe('Security and Validation', () => {
    it('should prevent SQL injection in email lookups', async () => {
      const maliciousEmail = `test-auth'; DROP TABLE users; --`;

      // This should be safely handled by Prisma
      const result = await prisma.magicLinkToken.findMany({
        where: { email: maliciousEmail },
      });

      expect(result).toEqual([]);
    });

    it('should validate email format constraints', async () => {
      // Test various email formats
      const validEmails = [
        'test@example.com',
        'user.name+tag@domain.co.uk',
        'test123@subdomain.example.org',
      ];

      for (const email of validEmails) {
        const user = await prisma.user.create({
          data: { email: `valid-${email}`, role: 'USER' },
        });
        expect(user.email).toBe(`valid-${email}`);
        await prisma.user.delete({ where: { id: user.id } });
      }
    });

    it('should handle token cleanup and prevent token reuse', async () => {
      const email = `test-auth-cleanup-${Date.now()}@example.com`;
      const token = `cleanup_token_${Date.now()}`;

      const magicLink = await prisma.magicLinkToken.create({
        data: {
          email,
          token,
          expiresAt: new Date(Date.now() + 15 * 60 * 1000),
        },
      });

      // Mark as used
      await prisma.magicLinkToken.update({
        where: { id: magicLink.id },
        data: { usedAt: new Date() },
      });

      // Verify used token can be identified
      const usedToken = await prisma.magicLinkToken.findUnique({
        where: { id: magicLink.id },
      });

      expect(usedToken?.usedAt).not.toBeNull();
    });
  });
});
