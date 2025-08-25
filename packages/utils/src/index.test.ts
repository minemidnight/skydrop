import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { formatDate, sleep, slugify, apiFetch, generateId } from './index';

describe('Date utilities', () => {
  describe('formatDate', () => {
    it('should format a valid date to ISO date string', () => {
      const date = new Date('2023-12-25T10:30:00Z');
      const result = formatDate(date);
      expect(result).toBe('2023-12-25');
    });

    it('should handle different timezones consistently', () => {
      const date = new Date('2023-12-25T23:59:59Z');
      const result = formatDate(date);
      expect(result).toBe('2023-12-25');
    });

    it('should handle leap year dates', () => {
      const date = new Date('2024-02-29T12:00:00Z');
      const result = formatDate(date);
      expect(result).toBe('2024-02-29');
    });

    it('should handle edge case dates', () => {
      const date = new Date('1970-01-01T00:00:00Z');
      const result = formatDate(date);
      expect(result).toBe('1970-01-01');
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
      await sleep(100);
      const end = Date.now();
      const elapsed = end - start;

      // Allow some tolerance for timing
      expect(elapsed).toBeGreaterThanOrEqual(90);
      expect(elapsed).toBeLessThan(200);
    });

    it('should handle zero milliseconds', async () => {
      const start = Date.now();
      await sleep(0);
      const end = Date.now();
      const elapsed = end - start;

      expect(elapsed).toBeLessThan(50);
    });

    it('should handle negative values gracefully', async () => {
      const start = Date.now();
      await sleep(-100);
      const end = Date.now();
      const elapsed = end - start;

      expect(elapsed).toBeLessThan(50);
    });
  });
});

describe('String utilities', () => {
  describe('slugify', () => {
    it('should convert text to lowercase slug', () => {
      const result = slugify('Hello World');
      expect(result).toBe('hello-world');
    });

    it('should remove special characters', () => {
      const result = slugify('Hello, World! @#$%');
      expect(result).toBe('hello-world');
    });

    it('should handle multiple spaces and underscores', () => {
      const result = slugify('Hello   World___Test');
      expect(result).toBe('hello-world-test');
    });

    it('should remove leading and trailing hyphens', () => {
      const result = slugify('---Hello World---');
      expect(result).toBe('hello-world');
    });

    it('should handle empty string', () => {
      const result = slugify('');
      expect(result).toBe('');
    });

    it('should handle string with only special characters', () => {
      const result = slugify('!@#$%^&*()');
      expect(result).toBe('');
    });

    it('should handle numbers and letters', () => {
      const result = slugify('Test 123 ABC');
      expect(result).toBe('test-123-abc');
    });

    it('should handle unicode characters', () => {
      const result = slugify('Café München');
      expect(result).toBe('caf-mnchen');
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

    it('should use absolute URL when path starts with http', async () => {
      const mockResponse = new Response('{}', { status: 200 });
      vi.mocked(global.fetch).mockResolvedValue(mockResponse);

      const url = 'https://api.example.com/test';
      await apiFetch(url);

      expect(global.fetch).toHaveBeenCalledWith(url, undefined);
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

    it('should fallback to BASE_URL when API_BASE_URL not available', async () => {
      process.env.BASE_URL = 'https://example.com';
      const mockResponse = new Response('{}', { status: 200 });
      vi.mocked(global.fetch).mockResolvedValue(mockResponse);

      await apiFetch('/test');

      expect(global.fetch).toHaveBeenCalledWith(
        'https://example.com/test',
        undefined
      );
    });

    it('should use empty base when no env vars set', async () => {
      delete process.env.API_BASE_URL;
      delete process.env.BASE_URL;
      const mockResponse = new Response('{}', { status: 200 });
      vi.mocked(global.fetch).mockResolvedValue(mockResponse);

      await apiFetch('/test');

      expect(global.fetch).toHaveBeenCalledWith('/test', undefined);
    });

    it('should pass through fetch options', async () => {
      process.env.API_BASE_URL = 'https://api.example.com';
      const mockResponse = new Response('{}', { status: 200 });
      vi.mocked(global.fetch).mockResolvedValue(mockResponse);

      const options = {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ test: 'data' }),
      };

      await apiFetch('/test', options);

      expect(global.fetch).toHaveBeenCalledWith(
        'https://api.example.com/test',
        options
      );
    });

    it('should return the fetch response', async () => {
      const mockResponse = new Response('{"success": true}', { status: 200 });
      vi.mocked(global.fetch).mockResolvedValue(mockResponse);

      const result = await apiFetch('/test');

      expect(result).toBe(mockResponse);
    });

    it('should handle fetch errors', async () => {
      const error = new Error('Network error');
      vi.mocked(global.fetch).mockRejectedValue(error);

      await expect(apiFetch('/test')).rejects.toThrow('Network error');
    });
  });
});

describe('ID generation', () => {
  describe('generateId', () => {
    it('should generate ID of specified length', () => {
      const id = generateId(10);
      expect(id).toHaveLength(10);
    });

    it('should generate different IDs on subsequent calls', () => {
      const id1 = generateId(10);
      const id2 = generateId(10);
      expect(id1).not.toBe(id2);
    });

    it('should generate hex characters only', () => {
      const id = generateId(20);
      expect(id).toMatch(/^[0-9a-f]+$/);
    });

    it('should handle length of 1', () => {
      const id = generateId(1);
      expect(id).toHaveLength(1);
      expect(id).toMatch(/^[0-9a-f]$/);
    });

    it('should handle larger lengths', () => {
      const id = generateId(100);
      expect(id).toHaveLength(100);
      expect(id).toMatch(/^[0-9a-f]+$/);
    });

    it('should handle even lengths efficiently', () => {
      const id = generateId(16);
      expect(id).toHaveLength(16);
    });

    it('should handle odd lengths correctly', () => {
      const id = generateId(15);
      expect(id).toHaveLength(15);
    });

    it('should generate cryptographically random IDs', () => {
      // Generate multiple IDs and check for patterns
      const ids = Array.from({ length: 100 }, () => generateId(8));
      const uniqueIds = new Set(ids);

      // All IDs should be unique
      expect(uniqueIds.size).toBe(100);

      // Check distribution of first character (should be roughly even)
      const firstChars = ids.map(id => id[0]);
      const charCounts = firstChars.reduce(
        (acc, char) => {
          acc[char] = (acc[char] || 0) + 1;
          return acc;
        },
        {} as Record<string, number>
      );

      // Should have reasonable distribution (not all the same character)
      expect(Object.keys(charCounts).length).toBeGreaterThan(1);
    });
  });
});
