import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm'],
  clean: true,
  external: ['@prisma/client', '.prisma/client', '@skydrop/db'],
  noExternal: ['@skydrop/shared', '@skydrop/types', '@skydrop/utils'],
});
