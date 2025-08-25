import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  generateId,
  hashPassword,
  verifyPassword,
  createDate,
  createSessionCookie,
  createBlankSessionCookie,
  readSessionCookie,
  parseSessionCookie,
} from './auth';

describe('Auth Library', () => {
  describe('generateId', () => {
    it('generates an ID with default length', () => {
      const id = generateId();
      expect(id).toHaveLength(15);
      expect(typeof id).toBe('string');
    });

    it('generates an ID with custom length', () => {
      const id = generateId(10);
      expect(id).toHaveLength(10);
    });

    it('generates unique IDs', () => {
      const id1 = generateId();
      const id2 = generateId();
      expect(id1).not.toBe(id2);
    });

    it('generates IDs with valid characters', () => {
      const id = generateId(100);
      // Should only contain alphanumeric characters
      expect(id).toMatch(/^[a-zA-Z0-9]+$/);
    });
  });

  describe('Password Hashing', () => {
    it('hashes passwords', async () => {
      const password = 'test-password-123';
      const hash = await hashPassword(password);

      expect(hash).toBeDefined();
      expect(hash).not.toBe(password);
      expect(typeof hash).toBe('string');
    });

    it('produces different hashes for same password', async () => {
      const password = 'test-password';
      const hash1 = await hashPassword(password);
      const hash2 = await hashPassword(password);

      expect(hash1).not.toBe(hash2);
    });

    it('verifies correct passwords', async () => {
      const password = 'correct-password';
      const hash = await hashPassword(password);

      const isValid = await verifyPassword(password, hash);
      expect(isValid).toBe(true);
    });

    it('rejects incorrect passwords', async () => {
      const password = 'correct-password';
      const wrongPassword = 'wrong-password';
      const hash = await hashPassword(password);

      const isValid = await verifyPassword(wrongPassword, hash);
      expect(isValid).toBe(false);
    });

    it('handles empty passwords', async () => {
      const hash = await hashPassword('');
      const isValid = await verifyPassword('', hash);
      expect(isValid).toBe(true);
    });

    it('handles special characters in passwords', async () => {
      const password = 'p@ssw0rd!#$%^&*()';
      const hash = await hashPassword(password);
      const isValid = await verifyPassword(password, hash);
      expect(isValid).toBe(true);
    });
  });

  describe('Date Utilities', () => {
    beforeEach(() => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2024-01-01T00:00:00Z'));
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('creates date with minutes offset', () => {
      const date = createDate({ amount: 15, unit: 'm' });
      const expected = new Date('2024-01-01T00:15:00Z');
      expect(date).toEqual(expected);
    });

    it('creates date with hours offset', () => {
      const date = createDate({ amount: 2, unit: 'h' });
      const expected = new Date('2024-01-01T02:00:00Z');
      expect(date).toEqual(expected);
    });

    it('creates date with days offset', () => {
      const date = createDate({ amount: 7, unit: 'd' });
      const expected = new Date('2024-01-08T00:00:00Z');
      expect(date).toEqual(expected);
    });

    it('handles negative offsets', () => {
      const date = createDate({ amount: -30, unit: 'm' });
      const expected = new Date('2023-12-31T23:30:00Z');
      expect(date).toEqual(expected);
    });

    it('handles zero offset', () => {
      const date = createDate({ amount: 0, unit: 'h' });
      const expected = new Date('2024-01-01T00:00:00Z');
      expect(date).toEqual(expected);
    });
  });

  describe('Session Cookies', () => {
    it('creates session cookie with correct format', () => {
      const sessionId = 'test-session-id';
      const expiresAt = new Date('2024-12-31T23:59:59Z');

      const cookie = createSessionCookie(sessionId, expiresAt);

      expect(cookie).toContain('session=test-session-id');
      expect(cookie).toContain('HttpOnly');
      expect(cookie).toContain('SameSite=Lax');
      expect(cookie).toContain('Path=/');
      expect(cookie).toContain('Expires=Tue, 31 Dec 2024 23:59:59 GMT');
    });

    it('creates secure cookie in production', () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';

      const cookie = createSessionCookie('test-id', new Date());
      expect(cookie).toContain('Secure');

      process.env.NODE_ENV = originalEnv;
    });

    it('creates non-secure cookie in development', () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'development';

      const cookie = createSessionCookie('test-id', new Date());
      expect(cookie).not.toContain('Secure');

      process.env.NODE_ENV = originalEnv;
    });

    it('creates blank session cookie for logout', () => {
      const cookie = createBlankSessionCookie();

      expect(cookie).toContain('session=');
      expect(cookie).toContain('Max-Age=0');
      expect(cookie).toContain('HttpOnly');
    });

    it('reads session ID from cookie string', () => {
      const cookieString = 'session=test-session-123; other=value';
      const sessionId = readSessionCookie(cookieString);

      expect(sessionId).toBe('test-session-123');
    });

    it('returns null for missing session cookie', () => {
      const cookieString = 'other=value; another=test';
      const sessionId = readSessionCookie(cookieString);

      expect(sessionId).toBeNull();
    });

    it('returns null for empty cookie string', () => {
      const sessionId = readSessionCookie('');
      expect(sessionId).toBeNull();
    });

    it('parses session cookie correctly', () => {
      const cookieString = 'session=abc123; Path=/; HttpOnly';
      const sessionId = parseSessionCookie(cookieString);

      expect(sessionId).toBe('abc123');
    });

    it('handles malformed cookie strings', () => {
      const sessionId1 = parseSessionCookie('invalid-cookie');
      const sessionId2 = parseSessionCookie('session=');
      const sessionId3 = parseSessionCookie('=value');

      expect(sessionId1).toBeNull();
      expect(sessionId2).toBe('');
      expect(sessionId3).toBeNull();
    });
  });

  describe('Edge Cases and Security', () => {
    it('handles very long passwords', async () => {
      const longPassword = 'a'.repeat(1000);
      const hash = await hashPassword(longPassword);
      const isValid = await verifyPassword(longPassword, hash);

      expect(isValid).toBe(true);
    });

    it('handles unicode characters in passwords', async () => {
      const unicodePassword = '🔒🗝️密码测试';
      const hash = await hashPassword(unicodePassword);
      const isValid = await verifyPassword(unicodePassword, hash);

      expect(isValid).toBe(true);
    });

    it('generates cryptographically secure IDs', () => {
      const ids = new Set();
      const iterations = 1000;

      for (let i = 0; i < iterations; i++) {
        ids.add(generateId());
      }

      // Should have no collisions
      expect(ids.size).toBe(iterations);
    });

    it('handles edge case dates', () => {
      vi.setSystemTime(new Date('2024-02-29T23:59:59Z')); // Leap year

      const date = createDate({ amount: 1, unit: 'd' });
      const expected = new Date('2024-03-01T23:59:59Z');

      expect(date).toEqual(expected);
    });

    it('validates session cookie format', () => {
      const validCookie = 'session=valid-session-id-123';
      const invalidCookies = [
        'session=',
        'session',
        '=session-id',
        'other=value',
        '',
        'session=id with spaces',
      ];

      expect(parseSessionCookie(validCookie)).toBe('valid-session-id-123');

      invalidCookies.forEach(cookie => {
        const result = parseSessionCookie(cookie);
        expect(result === null || result === '').toBe(true);
      });
    });
  });

  describe('Performance', () => {
    it('hashes passwords efficiently', async () => {
      const start = performance.now();
      await hashPassword('test-password');
      const end = performance.now();

      // Should complete within reasonable time (less than 1 second)
      expect(end - start).toBeLessThan(1000);
    });

    it('generates IDs efficiently', () => {
      const start = performance.now();
      for (let i = 0; i < 100; i++) {
        generateId();
      }
      const end = performance.now();

      // Should generate 100 IDs quickly
      expect(end - start).toBeLessThan(100);
    });
  });
});
