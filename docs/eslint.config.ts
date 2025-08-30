import tseslint from 'typescript-eslint'

const config: ReturnType<typeof tseslint.config> = tseslint.config([
  {
    ignores: [
      '.vitepress/dist/**',
      '.vitepress/cache/**',
      'node_modules/**',
      'dist/**',
    ],
  },
])

export default config
