import path from 'path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    // Disable all parallelism for complete test isolation
    fileParallelism: false,
    poolOptions: {
      threads: {
        singleThread: true,
      },
    },
    // Add test timeout to prevent hanging
    testTimeout: 30000,
    hookTimeout: 30000,
    teardownTimeout: 30000,
    // Use global setup and teardown for safe, automated test DB management.
    globalSetup: ['./tests/globalSetup.ts'],
    globalTeardown: ['./tests/globalTeardown.ts'],
    setupFiles: ['./tests/setup.ts'],
    // Include tests within the src directory as well as the top-level tests directory
    include: ['src/**/*.test.ts', 'tests/**/*.{test,spec}.ts'],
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
      '@skydrop/db': path.resolve(
        __dirname,
        '../../packages/db/src/index.ts'
      ),
      '@skydrop/types': path.resolve(
        __dirname,
        '../../packages/types/src/index.ts'
      ),
      '@skydrop/utils': path.resolve(
        __dirname,
        '../../packages/utils/src/index.ts'
      ),
      '@skydrop/shared': path.resolve(
        __dirname,
        '../../packages/shared/src/index.ts'
      ),
    },
  },
});
