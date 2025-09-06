import baseConfig from '@skydrop/eslint-config';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  // Global ignores
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/build/**',
      '**/.react-router/**',
      '**/coverage/**',
      '**/.turbo/**',
      '**/test-results/**',
      '**/playwright-report/**',
      '**/prisma/migrations/**',
      'apps/web/lighthouserc.ts',
      'apps/web/postcss.config.ts',
      '**/.wrangler/**',
      '**/.claude/**',
      'docs/.vitepress/cache/**',
      'docs/.vitepress/dist/**',
      '**/vitest.config.ts',
      'packages/db/src/generated/**',
    ],
  },

  // Base configuration for all files
  ...baseConfig,

  // Type-aware linting for TypeScript source files
  {
    files: ['**/*.ts', '**/*.tsx'],
    languageOptions: {
      parserOptions: {
        project: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      '@typescript-eslint/prefer-nullish-coalescing': 'warn',
      '@typescript-eslint/prefer-optional-chain': 'warn',
      '@typescript-eslint/no-deprecated': 'error',
    },
  },

  // Lenient configuration for config and script files
  {
    files: [
      '*.config.{js,ts}',
      'infrastructure/scripts/**/*.ts',
      'scripts/**/*.ts',
      'packages/cli/src/**/*.ts',
    ],
    rules: {
      'no-console': 'off',
    },
  }
);
