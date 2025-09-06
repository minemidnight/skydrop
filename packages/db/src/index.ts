import { PrismaClient } from './generated/client/index.js';

// Export all types and enums from the generated client
export * from './generated/client/index.js';

// Re-export the Prisma namespace for convenience
export { Prisma } from './generated/client/index.js';

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

export const prisma =
  globalForPrisma.prisma ||
  new PrismaClient({
    log:
      process.env.NODE_ENV === 'development'
        ? ['query', 'error', 'warn']
        : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}
