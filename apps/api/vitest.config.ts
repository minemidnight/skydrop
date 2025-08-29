import path from 'path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    // Use global setup and teardown for safe, automated test DB management.
    globalSetup: ['./tests/globalSetup.ts'],
    globalTeardown: ['./tests/globalTeardown.ts'],
    // The old setup file is no longer needed.
    setupFiles: [],
    include: ['tests/**/*.{test,spec}.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: [
        'node_modules/',
        'tests/',
        '**/*.d.ts',
        '**/*.config.*',
        'dist/',
        'src/lib/db.ts', // Exclude DB client from coverage
        'src/lib/auth.ts', // Exclude auth setup from coverage
      ],
      // Enforce minimum coverage thresholds for production readiness
      thresholds: {
        branches: 80,
        functions: 80,
        lines: 80,
        statements: 80,
      },
    },
  },
  resolve: {
    alias: {
      '~': path.resolve(__dirname, './src'),
    },
  },
});