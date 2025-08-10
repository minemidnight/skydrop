import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  test: {
    environment: 'node',
    setupFiles: ['./vitest.integration.setup.ts'],
    include: [
      '../../tests/integration/**/*.{test,spec}.{ts,tsx}',
    ],
    exclude: ['node_modules', '.next', 'e2e', 'tests/e2e', '../../tests/e2e'],
    testTimeout: 30000, // Integration tests may take longer
    hookTimeout: 30000,
  },
});