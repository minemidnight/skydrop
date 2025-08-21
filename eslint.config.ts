import { FlatCompat, Linter } from '@eslint/eslintrc';
import js from '@eslint/js';
import baseConfig from '@skydrop/eslint-config';
import tseslint from 'typescript-eslint';

const compat = new FlatCompat({
  baseDirectory: import.meta.url,
  recommendedConfig: js.configs.recommended,
});

export default tseslint.config(
  // 1. Global ignores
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
      'apps/web/lighthouserc.js',
      'apps/web/postcss.config.js',
      '**/.wrangler/**',
      '**/.claude/**',
      'docs/out/**',
    ],
  },

  // 2. Base configuration for all files
  ...compat.config(baseConfig),

  // 3. Type-aware linting for TypeScript source files ONLY
  {
    files: [
      'apps/api/src/**/*.ts',
      'apps/web/app/**/*.ts',
      'apps/web/app/**/*.tsx',
      'packages/*/src/**/*.ts',
      'apps/*/tests/**/*.ts',
      'apps/*/tests/**/*.tsx',
      'tests/**/*.ts',
    ],
    languageOptions: {
      parserOptions: {
        project: [
          './apps/*/tsconfig.json',
          './packages/*/tsconfig.json',
          './tests/tsconfig.json',
          './tsconfig.json',
        ],
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      // Moved type-aware rules here
      '@typescript-eslint/prefer-nullish-coalescing': 'warn',
      '@typescript-eslint/prefer-optional-chain': 'warn',
    },
  },

  // 4. Configuration for test files
  {
    files: [
      '**/tests/**/*.{ts,tsx}',
      '**/*.test.{ts,tsx}',
      '**/*.spec.{ts,tsx}',
    ],
    languageOptions: {
      globals: {
        vi: 'readonly',
        describe: 'readonly',
        it: 'readonly',
        expect: 'readonly',
        beforeEach: 'readonly',
        afterEach: 'readonly',
        test: 'readonly',
      },
    },
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
    },
  },

  // 5. Configuration for web-specific files (React)
  {
    files: ['apps/web/**/*.{ts,tsx}'],
    languageOptions: {
      globals: {
        window: 'readonly',
        document: 'readonly',
        navigator: 'readonly',
        React: 'readonly',
      },
    },
  },

  // 6. Lenient configuration for config, scripts, and seed files
  {
    files: [
      '*.{js,ts}',
      'scripts/**/*.{js,ts}',
      'packages/cli/src/**/*.{js,ts}',
      'apps/web/prisma/seed.ts',
      'infrastructure/scripts/**/*.ts',
    ],
    rules: {
      '@typescript-eslint/no-var-requires': 'off',
      'no-console': 'off',
      '@typescript-eslint/no-use-before-define': 'off', // Often fine in scripts
    },
  }
) as Linter.Config[];
