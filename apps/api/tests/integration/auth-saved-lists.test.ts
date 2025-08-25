/**
 * Verification: Authentication & Saved Lists Tests
 *
 * Tests magic link authentication, session management, and saved dropzones functionality
 * Ensures proper user flows, security, and data persistence
 */

import { PrismaClient } from '@prisma/client';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';

import { generateId, sha256, encodeHex } from '../../src/lib/auth';

const prisma = new PrismaClient();

describe('Authentication & Saved Lists', () => {
  const cleanup = async () => {
    const testUsers = await prisma.user.findMany({
      where: { email: { contains: 'test-auth' } },
      select: { id: true },
    });
    const userIds = testUsers.map(u => u.id);

    if (userIds.length > 0) {
      await prisma.magicLinkToken.deleteMany({
        where: { userId: { in: userIds } },
      });
      await prisma.savedDropzone.deleteMany({
        where: { userId: { in: userIds } },
      });
      await prisma.session.deleteMany({ where: { userId: { in: userIds } } });
    }
    await prisma.user.deleteMany({
      where: { email: { contains: 'test-auth' } },
    });
  };

  beforeEach(cleanup);
  afterEach(cleanup);

  describe('Magic Link Token Management', () => {
    it('should create magic link token with proper expiration', async () => {
      const email = `test-auth-magic-${Date.now()}@example.com`;
      const user = await prisma.user.create({
        data: { id: generateId(15), email },
      });
      const token = generateId(40);
      const tokenHash = encodeHex(
        await sha256(new TextEncoder().encode(token))
      );
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

      const magicLink = await prisma.magicLinkToken.create({
        data: {
          userId: user.id,
          tokenHash,
          expiresAt,
        },
      });

      expect(magicLink).toMatchObject({
        id: expect.any(String),
        userId: user.id,
        tokenHash,
        expiresAt,
      });

      // Verify token is unique
      await expect(
        prisma.magicLinkToken.create({
          data: { userId: user.id, tokenHash, expiresAt },
        })
      ).rejects.toThrow();
    });
  });

  describe('User Creation and Management', () => {
    it('should create user account', async () => {
      const email = `test-auth-user-${Date.now()}@example.com`;
      const user = await prisma.user.create({
        data: {
          id: generateId(15),
          email,
          role: 'USER',
          isActive: true,
        },
      });

      expect(user).toMatchObject({
        id: expect.any(String),
        email,
        role: 'USER',
        isActive: true,
        createdAt: expect.any(Date),
        updatedAt: expect.any(Date),
      });
    });
  });

  describe('Session Management', () => {
    it('should create and manage user sessions', async () => {
      const email = `test-auth-session-${Date.now()}@example.com`;
      const user = await prisma.user.create({
        data: { id: generateId(15), email, role: 'USER' },
      });

      const session = await prisma.session.create({
        data: {
          id: generateId(40),
          userId: user.id,
          expiresAt: new Date(Date.now() + 3600 * 1000),
        },
        include: {
          user: true,
        },
      });

      expect(session).toMatchObject({
        id: expect.any(String),
        userId: user.id,
        user: {
          email,
          role: 'USER',
        },
      });
    });

    it('should cascade delete sessions when user is deleted', async () => {
      const email = `test-auth-cascade-${Date.now()}@example.com`;
      const user = await prisma.user.create({
        data: { id: generateId(15), email, role: 'USER' },
      });
      const session = await prisma.session.create({
        data: {
          id: generateId(40),
          userId: user.id,
          expiresAt: new Date(Date.now() + 3600 * 1000),
        },
      });

      await prisma.user.delete({ where: { id: user.id } });
      const orphanedSession = await prisma.session.findUnique({
        where: { id: session.id },
      });
      expect(orphanedSession).toBeNull();
    });
  });

  describe('Saved Dropzones Functionality', () => {
    let testUser: any;
    let testDropzone: any;

    beforeEach(async () => {
      testUser = await prisma.user.create({
        data: {
          id: generateId(15),
          email: `test-auth-saved-${Date.now()}@example.com`,
          role: 'USER',
        },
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

    afterEach(async () => {
      await prisma.dropzone.delete({ where: { id: testDropzone.id } });
    });

    it('should save dropzone for authenticated user', async () => {
      const savedDropzone = await prisma.savedDropzone.create({
        data: {
          userId: testUser.id,
          dropzoneId: testDropzone.id,
        },
      });
      expect(savedDropzone).toMatchObject({
        userId: testUser.id,
        dropzoneId: testDropzone.id,
      });
    });

    it('should enforce unique constraints on user-dropzone combinations', async () => {
      await prisma.savedDropzone.create({
        data: {
          userId: testUser.id,
          dropzoneId: testDropzone.id,
        },
      });
      await expect(
        prisma.savedDropzone.create({
          data: {
            userId: testUser.id,
            dropzoneId: testDropzone.id,
          },
        })
      ).rejects.toThrow();
    });
  });
});
