import { FlatCompat } from '@eslint/eslintrc';
import nodeConfig from '@skydrop/eslint-config/node.js';

const compat = new FlatCompat();

export default [
  {
    ignores: ['dist/**', 'node_modules/**'],
  },
  ...compat.config(nodeConfig),
  {
    files: ['**/*.ts'],
    languageOptions: {
      parserOptions: {
        project: './tsconfig.json',
      },
    },
  },
];
