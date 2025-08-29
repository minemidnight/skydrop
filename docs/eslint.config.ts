import tseslint from 'typescript-eslint';

export default tseslint.config({
  ignores: [
    '.vitepress/dist/**',
    '.vitepress/cache/**',
    'node_modules/**',
    'dist/**',
  ],
});