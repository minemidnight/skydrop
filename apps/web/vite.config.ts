import path from 'path';
import { fileURLToPath } from 'url';

import react from '@vitejs/plugin-react';
import tsconfigPaths from 'vite-tsconfig-paths';
import { defineConfig } from 'vitest/config';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default defineConfig({
  plugins: [react(), tsconfigPaths()],
  build: {
    outDir: 'dist',
    sourcemap: true,
  },
  server: {
    port: 47200,
  },
  test: {
    globals: true,
    environment: 'jsdom',
    css: true,
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/**/*.{test,spec}.{ts,tsx}'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: [
        'node_modules/',
        'tests/',
        '**/*.d.ts',
        '**/*.config.*',
        'build/',
        'dist/',
        'app/lib/env.ts', // Environment variables are not testable logic
        'app/routes.ts', // This is configuration, not logic
        'app/components/ErrorBoundary.tsx', // Difficult to test reliably
      ],
      // Enforce coverage thresholds for production readiness
      thresholds: {
        branches: 80,
        functions: 80,
        lines: 80,
        statements: 80,
      },
    },
  },
  // Add path alias for consistency with tsconfig.json
  resolve: {
    alias: {
      '~': path.resolve(__dirname, './app'),
    },
  },
});
