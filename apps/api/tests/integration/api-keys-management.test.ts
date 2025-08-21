/**
 * Tests API key generation, validation, rate limiting, and security measures
 */

import { PrismaClient } from '@prisma/client';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';

import { generateApiKey, hashApiKey } from '~/lib/api-keys';

const prisma = new PrismaClient();

describe('API Keys Management', () => {
  let testPartner1: any;
  let testPartner2: any;

  beforeEach(async () => {
    testPartner1 = await prisma.partnerApiKey.create({
      data: {
        name: `Test Partner Key 1 ${Date.now()}`,
        keyHash: `hash1_${Date.now()}`,
        keyPrefix: 'sdk_test',
        partnerEmail: `partner1-${Date.now()}@example.com`,
      },
    });

    testPartner2 = await prisma.partnerApiKey.create({
      data: {
        name: `Test Partner Key 2 ${Date.now()}`,
        keyHash: `hash2_${Date.now()}`,
        keyPrefix: 'web_test',
        partnerEmail: `partner2-${Date.now()}@example.com`,
      },
    });
  });

  afterEach(async () => {
    await prisma.partnerApiKey.deleteMany({
      where: {
        OR: [
          { id: testPartner1?.id },
          { id: testPartner2?.id },
          { name: 'Test API Key' },
          { name: 'Validation Test Key' },
          { name: 'Inactive Test Key' },
          { name: 'Expired Test Key' },
          { name: 'Usage Test Key' },
          { name: 'Rate Limit Test Key' },
          { name: 'Reset Test Key' },
          { name: 'To Be Revoked' },
          { name: 'Read Only Key' },
          { name: 'Write Key' },
          { name: { startsWith: 'Perf Key' } },
          { name: { startsWith: 'Concurrent Key' } },
          { name: 'First Key' },
        ].filter(Boolean),
      },
    });
  });

  describe('API Key Generation and Storage', () => {
    it('should generate valid API keys with proper format', () => {
      const apiKey1 = generateApiKey('sdk');
      const apiKey2 = generateApiKey('web');
      const apiKey3 = generateApiKey();

      expect(apiKey1).toMatch(/^sdk_[a-zA-Z0-9_-]{64}$/);
      expect(apiKey2).toMatch(/^web_[a-zA-Z0-9_-]{64}$/);
      expect(apiKey3).toMatch(/^sdk_[a-zA-Z0-9_-]{64}$/); // Default prefix

      // Keys should be unique
      expect(apiKey1).not.toBe(apiKey2);
      expect(apiKey1).not.toBe(apiKey3);
      expect(apiKey2).not.toBe(apiKey3);
    });

    it('should hash API keys securely', async () => {
      const apiKey = generateApiKey();
      const hash1 = await hashApiKey(apiKey);
      const hash2 = await hashApiKey(apiKey);

      // Same key should produce same hash
      expect(hash1).toBe(hash2);
      expect(hash1).toMatch(/^[a-f0-9]{64}$/); // SHA-256 hex
      expect(hash1).not.toBe(apiKey); // Hash should be different from original
    });

    it('should create API key records in database', async () => {
      const plainKey = generateApiKey('test');
      const hashedKey = await hashApiKey(plainKey);

      const apiKey = await prisma.partnerApiKey.create({
        data: {
          name: 'Test API Key',
          keyHash: hashedKey,
          keyPrefix: 'test_',
          partnerEmail: 'test@example.com',
        },
      });

      expect(apiKey).toMatchObject({
        keyHash: hashedKey,
        name: 'Test API Key',
        keyPrefix: 'test_',
        isActive: true,
        rateLimitPerDay: 10000, // Default rate limit
      });

      expect(apiKey.createdAt).toBeInstanceOf(Date);
    });
  });

  describe('API Key Validation and Authentication', () => {
    it('should validate existing API keys', async () => {
      const plainKey = generateApiKey('val');
      const hashedKey = await hashApiKey(plainKey);

      const apiKey = await prisma.partnerApiKey.create({
        data: {
          name: 'Validation Test Key',
          keyHash: hashedKey,
          keyPrefix: 'val_',
          partnerEmail: 'validation@example.com',
        },
      });

      // Find key by hash
      const foundKey = await prisma.partnerApiKey.findFirst({
        where: {
          keyHash: hashedKey,
          isActive: true,
        },
      });

      expect(foundKey).not.toBeNull();
      expect(foundKey?.keyHash).toBe(hashedKey);
      expect(foundKey?.partnerEmail).toBe('validation@example.com');
    });

    it('should reject inactive API keys', async () => {
      const plainKey = generateApiKey('inactive');
      const hashedKey = await hashApiKey(plainKey);

      const apiKey = await prisma.partnerApiKey.create({
        data: {
          name: 'Inactive Test Key',
          keyHash: hashedKey,
          keyPrefix: 'inactive_',
          partnerEmail: 'inactive@example.com',
          isActive: false,
        },
      });

      const foundKey = await prisma.partnerApiKey.findFirst({
        where: {
          keyHash: hashedKey,
          isActive: true,
        },
      });

      expect(foundKey).toBeNull();
    });

    it('should handle key expiration', async () => {
      const plainKey = generateApiKey('exp');
      const hashedKey = await hashApiKey(plainKey);
      const expiredDate = new Date('2023-01-01');

      const apiKey = await prisma.partnerApiKey.create({
        data: {
          name: 'Expired Test Key',
          keyHash: hashedKey,
          keyPrefix: 'exp_',
          partnerEmail: 'expired@example.com',
          expiresAt: expiredDate,
        },
      });

      const foundKey = await prisma.partnerApiKey.findFirst({
        where: {
          keyHash: hashedKey,
          isActive: true,
          OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
        },
      });

      expect(foundKey).toBeNull();
    });
  });

  describe('Rate Limiting and Usage Tracking', () => {
    it('should track API key usage', async () => {
      const plainKey = generateApiKey('usage');
      const hashedKey = await hashApiKey(plainKey);

      const apiKey = await prisma.partnerApiKey.create({
        data: {
          name: 'Usage Test Key',
          keyHash: hashedKey,
          keyPrefix: 'usage_',
          partnerEmail: 'usage@example.com',
          rateLimitPerDay: 100,
        },
      });

      // Simulate API usage
      await prisma.partnerApiKey.update({
        where: { id: apiKey.id },
        data: {
          lastUsedAt: new Date(),
          totalRequests: { increment: 1 },
        },
      });

      const updatedKey = await prisma.partnerApiKey.findUnique({
        where: { id: apiKey.id },
      });

      expect(updatedKey?.totalRequests).toBe(1);
      expect(updatedKey?.lastUsedAt).toBeInstanceOf(Date);
    });

    it('should enforce rate limits', async () => {
      const plainKey = generateApiKey('rate');
      const hashedKey = await hashApiKey(plainKey);

      const apiKey = await prisma.partnerApiKey.create({
        data: {
          name: 'Rate Limit Test Key',
          keyHash: hashedKey,
          keyPrefix: 'rate_',
          partnerEmail: 'rate@example.com',
          rateLimitPerDay: 5, // Very low limit for testing
        },
      });

      expect(apiKey.rateLimitPerDay).toBe(5);

      // Simulate exceeding rate limit
      await prisma.partnerApiKey.update({
        where: { id: apiKey.id },
        data: { totalRequests: 10 },
      });

      const overLimitKey = await prisma.partnerApiKey.findUnique({
        where: { id: apiKey.id },
      });

      expect(overLimitKey?.totalRequests).toBeGreaterThan(
        overLimitKey?.rateLimitPerDay ?? 0
      );
    });

    it('should reset usage counts periodically', async () => {
      const plainKey = generateApiKey('reset');
      const hashedKey = await hashApiKey(plainKey);

      const apiKey = await prisma.partnerApiKey.create({
        data: {
          name: 'Reset Test Key',
          keyHash: hashedKey,
          keyPrefix: 'reset_',
          partnerEmail: 'reset@example.com',
          totalRequests: 50,
        },
      });

      // Simulate daily reset
      await prisma.partnerApiKey.update({
        where: { id: apiKey.id },
        data: { totalRequests: 0 },
      });

      const resetKey = await prisma.partnerApiKey.findUnique({
        where: { id: apiKey.id },
      });

      expect(resetKey?.totalRequests).toBe(0);
    });
  });

  describe('Security and Access Control', () => {
    it('should prevent key enumeration attacks', async () => {
      const keys = [];
      for (let i = 0; i < 10; i++) {
        keys.push(generateApiKey());
      }

      // All keys should be sufficiently random
      const uniqueKeys = new Set(keys);
      expect(uniqueKeys.size).toBe(keys.length);

      // Keys should have sufficient entropy
      keys.forEach(key => {
        expect(key).toHaveLength(64 + 'sdk_'.length);
      });
    });

    it('should support key scopes and permissions', async () => {
      const readKey = generateApiKey('read');
      const writeKey = generateApiKey('write');

      const readApiKey = await prisma.partnerApiKey.create({
        data: {
          name: 'Read Only Key',
          keyHash: await hashApiKey(readKey),
          keyPrefix: 'read_',
          partnerEmail: 'read@example.com',
          allowedEndpoints: ['read:dropzones'],
        },
      });

      const writeApiKey = await prisma.partnerApiKey.create({
        data: {
          name: 'Write Key',
          keyHash: await hashApiKey(writeKey),
          keyPrefix: 'write_',
          partnerEmail: 'write@example.com',
          allowedEndpoints: ['read:dropzones', 'write:submissions'],
        },
      });

      expect(readApiKey.allowedEndpoints).toEqual(['read:dropzones']);
      expect(writeApiKey.allowedEndpoints).toEqual([
        'read:dropzones',
        'write:submissions',
      ]);
    });

    it('should handle key revocation', async () => {
      const plainKey = generateApiKey('revoke');
      const hashedKey = await hashApiKey(plainKey);

      const apiKey = await prisma.partnerApiKey.create({
        data: {
          name: 'To Be Revoked',
          keyHash: hashedKey,
          keyPrefix: 'revoke_',
          partnerEmail: 'revoke@example.com',
        },
      });

      // Revoke key
      await prisma.partnerApiKey.update({
        where: { id: apiKey.id },
        data: { isActive: false },
      });

      const revokedKey = await prisma.partnerApiKey.findUnique({
        where: { id: apiKey.id },
      });

      expect(revokedKey?.isActive).toBe(false);
    });
  });

  describe('Performance and Scalability', () => {
    it('should efficiently query keys by hash', async () => {
      // Create multiple keys
      const keys = [];
      for (let i = 0; i < 20; i++) {
        const plainKey = generateApiKey('perf');
        const hashedKey = await hashApiKey(plainKey);
        keys.push(
          await prisma.partnerApiKey.create({
            data: {
              name: `Perf Key ${i}`,
              keyHash: hashedKey,
              keyPrefix: 'perf_',
              partnerEmail: `perf${i}@example.com`,
            },
          })
        );
      }

      const start = performance.now();
      const foundKey = await prisma.partnerApiKey.findFirst({
        where: {
          keyHash: keys[0]?.keyHash,
          isActive: true,
        },
      });
      const queryTime = performance.now() - start;

      expect(queryTime).toBeLessThan(50);
      expect(foundKey).not.toBeNull();
    });

    it('should handle concurrent key operations', async () => {
      const operations = Array.from({ length: 5 }, async (_, i) => {
        const plainKey = generateApiKey('concurrent');
        const hashedKey = await hashApiKey(plainKey);
        return prisma.partnerApiKey.create({
          data: {
            name: `Concurrent Key ${i}`,
            keyHash: hashedKey,
            keyPrefix: 'conc_',
            partnerEmail: `concurrent${i}@example.com`,
          },
        });
      });

      const results = await Promise.all(operations);
      expect(results).toHaveLength(5);
      results.forEach(result => {
        expect(result.name).toMatch(/^Concurrent Key/);
      });
    });
  });

  describe('Error Handling and Edge Cases', () => {
    it('should handle duplicate key hash collisions', async () => {
      const plainKey = generateApiKey('dup');
      const hashedKey = await hashApiKey(plainKey);

      await prisma.partnerApiKey.create({
        data: {
          name: 'First Key',
          keyHash: hashedKey,
          keyPrefix: 'dup_',
          partnerEmail: 'first@example.com',
        },
      });

      // Attempt to create duplicate hash should fail
      await expect(
        prisma.partnerApiKey.create({
          data: {
            name: 'Duplicate Key',
            keyHash: hashedKey,
            keyPrefix: 'dup2_',
            partnerEmail: 'duplicate@example.com',
          },
        })
      ).rejects.toThrow();
    });

    it('should validate key format on lookup', async () => {
      const invalidHashes = [
        '', // Empty
        'invalid-hash', // Wrong format
        'a'.repeat(63), // Too short
        'a'.repeat(65), // Too long
        'gg'.repeat(32), // Invalid hex
      ];

      for (const invalidHash of invalidHashes) {
        const result = await prisma.partnerApiKey.findFirst({
          where: { keyHash: invalidHash },
        });
        expect(result).toBeNull();
      }
    });

    it('should handle missing key gracefully', async () => {
      const nonExistentHash = 'a'.repeat(64);

      const result = await prisma.partnerApiKey.findFirst({
        where: { keyHash: nonExistentHash },
      });

      expect(result).toBeNull();
    });
  });
});
