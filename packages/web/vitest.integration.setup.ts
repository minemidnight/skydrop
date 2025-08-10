import '@testing-library/jest-dom/vitest';

// Integration tests use real database - no mocking
// Set up test database URL if not provided
if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = 'postgresql://postgres:postgres@localhost:5432/skydrop_test';
}

// Set test environment variables
(process.env as any).NODE_ENV = 'test';