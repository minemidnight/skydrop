import { describe, it, expect } from 'vitest';
import { generateId } from './auth';

describe('Auth Library Utilities', () => {
  describe('generateId', () => {
    it('generates an ID with default length', () => {
      const id = generateId();
      expect(id).toHaveLength(21);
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

    it('generates IDs with URL-safe characters', () => {
      const id = generateId(100);
      expect(id).toMatch(/^[a-zA-Z0-9_-]+$/);
    });
  });
});