import type { Linter } from 'eslint';
import baseConfig from './base.js';

const config: any = {
  ...baseConfig,
  env: {
    ...baseConfig.env,
    node: true,
    es6: true,
  },
  rules: {
    ...baseConfig.rules,
    'no-console': 'off',
  },
};

export default config;
