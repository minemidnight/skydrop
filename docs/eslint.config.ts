import type { Linter } from 'eslint'
import config from '@skydrop/eslint-config'

const eslintConfig: Linter.Config[] = [
  ...(Array.isArray(config) ? config : [config]),
  {
    ignores: [
      'dist/',
      '.vitepress/dist/',
      '.vitepress/cache/',
      'node_modules/',
      'out/',
    ],
  },
  {
    files: ['**/*.{js,ts,vue}'],
    rules: {
      // VitePress specific overrides
      'no-console': 'off', // Allow console in docs
    },
  },
]

export default eslintConfig
