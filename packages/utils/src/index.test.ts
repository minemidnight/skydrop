import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { formatDate, sleep, slugify, apiFetch, generateId } from './index';

describe('ID generation', () => {
  describe('generateId', () => {
    it('should generate an ID with default length', () => {
      const id = generateId();
      expect(id).toHaveLength(21);
      expect(typeof id).toBe('string');
    });

    it('should generate an ID with custom length', () => {
      const id = generateId(10);
      expect(id).toHaveLength(10);
    });

    it('should generate unique IDs', () => {
      const id1 = generateId();
      const id2 = generateId();
      expect(id1).not.toBe(id2);
    });

    it('should generate IDs with URL-safe characters', () => {
      const id = generateId(100);
      expect(id).toMatch(/^[a-zA-Z0-9_-]+$/);
    });
  });
});

describe('Date utilities', () => {
  describe('formatDate', () => {
    it('should format a valid date to human-readable string', () => {
      const date = new Date('2023-12-25T10:30:00Z');
      const result = formatDate(date);
      expect(result).toBe('December 25, 2023');
    });

    it('should throw error for invalid date', () => {
      const invalidDate = new Date('invalid');
      expect(() => formatDate(invalidDate)).toThrow('Invalid date format');
    });
  });
});

describe('Async utilities', () => {
  describe('sleep', () => {
    it('should resolve after specified milliseconds', async () => {
      const start = Date.now();
      await sleep(50);
      const end = Date.now();
      expect(end - start).toBeGreaterThanOrEqual(45);
    });
  });
});

describe('String utilities', () => {
  describe('slugify', () => {
    it('should convert text to lowercase slug', () => {
      const result = slugify('Hello World');
      expect(result).toBe('hello-world');
    });
  });
});

describe('API utilities', () => {
  describe('apiFetch', () => {
    const originalFetch = global.fetch;
    const originalEnv = process.env;

    beforeEach(() => {
      global.fetch = vi.fn();
      process.env = { ...originalEnv };
    });

    afterEach(() => {
      global.fetch = originalFetch;
      process.env = originalEnv;
    });

    it('should use API_BASE_URL when available', async () => {
      process.env.API_BASE_URL = 'https://api.example.com';
      const mockResponse = new Response('{}', { status: 200 });
      vi.mocked(global.fetch).mockResolvedValue(mockResponse);

      await apiFetch('/test');

      expect(global.fetch).toHaveBeenCalledWith(
        'https://api.example.com/test',
        undefined
      );
    });
  });
});
