import { defineConfig } from 'prisma/config';
import path from 'node:path';

export default defineConfig({
  // Use the schema directory to load multi-file Prisma schema
  schema: path.join('prisma', 'schema'),
  migrations: {
    seed: 'tsx prisma/seed.ts',
  },
});
