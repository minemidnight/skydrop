import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

const databaseUrl = process.env.DATABASE_URL;

// Only pass datasources when DATABASE_URL is defined; otherwise let Prisma
// resolve at runtime to avoid build-time constructor validation errors
const prismaOptions: ConstructorParameters<typeof PrismaClient>[0] = {
  log:
    process.env.NODE_ENV === 'development'
      ? ['query', 'error', 'warn']
      : ['error', 'warn'],
  ...(databaseUrl
    ? {
        datasources: {
          db: { url: databaseUrl },
        },
      }
    : {}),
};

export const prisma: PrismaClient =
  globalForPrisma.prisma ?? new PrismaClient(prismaOptions);

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}
