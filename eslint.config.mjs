import { FlatCompat } from '@eslint/eslintrc';
import baseConfig from '@skydrop/eslint-config/base.js';

const compat = new FlatCompat();

export default [
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/.next/**',
      '**/coverage/**',
      '**/.turbo/**',
      '**/test-results/**',
      '**/playwright-report/**',
      '**/.serena/**',
      '**/.swarm/**',
      '**/.claude-flow/**',
      '**/prisma/migrations/**',
    ],
  },
  ...compat.config(baseConfig),
  {
    files: ['**/*.ts', '**/*.tsx', '**/*.js', '**/*.jsx'],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.json', './packages/*/tsconfig.json'],
      },
    },
  },
];
