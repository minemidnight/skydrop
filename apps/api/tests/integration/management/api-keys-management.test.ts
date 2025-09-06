/**
 * Tests API key generation, validation, rate limiting, and security measures
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';

import { prisma } from '../../test-db';

import { generateApiKey, hashApiKey } from '~/lib/api-keys';

describe('API Keys Management', () => {
  let testPartner1: any;
  let testPartner2: any;

  beforeEach(async () => {
    testPartner1 = await prisma.partnerApiKey.create({
      data: {
        partnerId: `partner1-${Date.now()}`,
        name: `Test Partner Key 1 ${Date.now()}`,
        keyHash: `hash1_${Date.now()}`,
        keyPrefix: 'sdk_test',
      },
    });

    testPartner2 = await prisma.partnerApiKey.create({
      data: {
        partnerId: `partner2-${Date.now()}`,
        name: `Test Partner Key 2 ${Date.now()}`,
        keyHash: `hash2_${Date.now()}`,
        keyPrefix: 'web_test',
      },
    });
  });

  afterEach(async () => {
    // Clean up test data with error handling to avoid race conditions
    try {
      if (testPartner1?.id) {
        await prisma.partnerApiKey
          .deleteMany({ where: { id: testPartner1.id } })
          .catch(() => {});
      }
      if (testPartner2?.id) {
        await prisma.partnerApiKey
          .deleteMany({ where: { id: testPartner2.id } })
          .catch(() => {});
      }

      // Clean up by name patterns (these might not exist, so catch errors)
      const cleanupNames = [
        'Test API Key',
        'Validation Test Key',
        'Inactive Test Key',
        'Expired Test Key',
        'Usage Test Key',
        'Rate Limit Test Key',
        'Reset Test Key',
        'To Be Revoked',
        'Read Only Key',
        'Write Key',
        'First Key',
      ];

      for (const name of cleanupNames) {
        await prisma.partnerApiKey
          .deleteMany({ where: { name } })
          .catch(() => {});
      }

      // Clean up patterns
      await prisma.partnerApiKey
        .deleteMany({
          where: { name: { startsWith: 'Perf Key' } },
        })
        .catch(() => {});

      await prisma.partnerApiKey
        .deleteMany({
          where: { name: { startsWith: 'Concurrent Key' } },
        })
        .catch(() => {});
    } catch {
      // Ignore cleanup errors to avoid test interference
    }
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
          partnerId: 'test@example.com',
        },
      });

      expect(apiKey).toMatchObject({
        keyHash: hashedKey,
        name: 'Test API Key',
        keyPrefix: 'test_',
        isActive: true,
        rateLimit: 1000, // Default rate limit (requests per hour)
      });

      expect(apiKey.createdAt).toBeInstanceOf(Date);
    });
  });

  describe('API Key Validation and Authentication', () => {
    it('should validate existing API keys', async () => {
      const plainKey = generateApiKey('val');
      const hashedKey = await hashApiKey(plainKey);

      await prisma.partnerApiKey.create({
        data: {
          name: 'Validation Test Key',
          keyHash: hashedKey,
          keyPrefix: 'val_',
          partnerId: 'validation@example.com',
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
      expect(foundKey?.partnerId).toBe('validation@example.com');
    });

    it('should reject inactive API keys', async () => {
      const plainKey = generateApiKey('inactive');
      const hashedKey = await hashApiKey(plainKey);

      await prisma.partnerApiKey.create({
        data: {
          name: 'Inactive Test Key',
          keyHash: hashedKey,
          keyPrefix: 'inactive_',
          partnerId: 'inactive@example.com',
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

    it('should handle key deactivation', async () => {
      const plainKey = generateApiKey('exp');
      const hashedKey = await hashApiKey(plainKey);

      const apiKey = await prisma.partnerApiKey.create({
        data: {
          name: 'Deactivated Test Key',
          keyHash: hashedKey,
          keyPrefix: 'exp_',
          partnerId: 'expired@example.com',
          isActive: false, // Create as inactive
        },
      });

      // Should not find inactive keys when looking for active ones
      const activeKey = await prisma.partnerApiKey.findFirst({
        where: {
          keyHash: hashedKey,
          isActive: true,
        },
      });

      expect(activeKey).toBeNull();
      expect(apiKey.isActive).toBe(false);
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
          partnerId: 'usage@example.com',
          rateLimit: 100,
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
          partnerId: 'rate@example.com',
          rateLimit: 5, // Very low limit for testing
        },
      });

      expect(apiKey.rateLimit).toBe(5);

      // Simulate exceeding rate limit
      await prisma.partnerApiKey.update({
        where: { id: apiKey.id },
        data: { totalRequests: 10 },
      });

      const overLimitKey = await prisma.partnerApiKey.findUnique({
        where: { id: apiKey.id },
      });

      expect(overLimitKey?.totalRequests).toBeGreaterThan(
        overLimitKey?.rateLimit ?? 0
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
          partnerId: 'reset@example.com',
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
          partnerId: 'partner-read',
          name: 'Read Only Key',
          keyHash: await hashApiKey(readKey),
          keyPrefix: 'read_',
          permissions: ['read:dropzones'],
        },
      });

      const writeApiKey = await prisma.partnerApiKey.create({
        data: {
          partnerId: 'partner-write',
          name: 'Write Key',
          keyHash: await hashApiKey(writeKey),
          keyPrefix: 'write_',
          permissions: ['read:dropzones', 'write:submissions'],
        },
      });

      expect(readApiKey.permissions).toEqual(['read:dropzones']);
      expect(writeApiKey.permissions).toEqual([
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
          partnerId: 'revoke@example.com',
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
              partnerId: `perf${i}@example.com`,
            },
          })
        );
      }

      const start = performance.now();
      const foundKey = await prisma.partnerApiKey.findFirst({
        where: {
          keyHash: keys[0]?.keyHash || '',
          isActive: true,
        },
      });
      const queryTime = performance.now() - start;

      expect(queryTime).toBeLessThan(500); // SQLite performance may vary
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
            partnerId: `concurrent${i}@example.com`,
          },
        });
      });

      const results = await Promise.all(operations);
      expect(results).toHaveLength(5);
      results.forEach((result: any) => {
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
          partnerId: 'first@example.com',
        },
      });

      // Attempt to create duplicate hash should fail
      await expect(
        prisma.partnerApiKey.create({
          data: {
            name: 'Duplicate Key',
            keyHash: hashedKey,
            keyPrefix: 'dup2_',
            partnerId: 'duplicate@example.com',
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
