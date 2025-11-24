import { createRequire } from 'module';
import {
  PrismaClient as PostgresPrismaClient,
  Prisma as PostgresPrisma,
} from './generated/client/client.js';
import pg from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';

const { Pool } = pg;
// Export all types and enums from the generated Postgres client by default
// This includes the Prisma namespace for both type and value usage
export * from './generated/client/client.js';

// Create require function for ESM compatibility
const requireModule = createRequire(import.meta.url);

type PrismaClientMap = {
  postgres?: PostgresPrismaClient;
  sqlite?: PostgresPrismaClient;
};

const globalForPrisma = globalThis as unknown as { prismaClients?: PrismaClientMap };

const isSqlite = process.env.DB_PROVIDER === 'sqlite';
const clientKey: keyof PrismaClientMap = isSqlite ? 'sqlite' : 'postgres';

type PrismaModule = {
  PrismaClient: typeof PostgresPrismaClient;
  Prisma: typeof PostgresPrisma;
};

function isModuleNotFoundError(error: unknown): error is NodeJS.ErrnoException {
  return (
    error instanceof Error &&
    'code' in error &&
    (error as NodeJS.ErrnoException).code === 'ERR_MODULE_NOT_FOUND'
  );
}

let prismaModule: PrismaModule = {
  PrismaClient: PostgresPrismaClient,
  Prisma: PostgresPrisma,
};

if (isSqlite) {
  try {
    // Use require for CommonJS compatibility (avoid top-level await issues with tsx)
    prismaModule = requireModule('./generated/sqlite-client/index.js') as unknown as PrismaModule;
  } catch (error) {
    if (isModuleNotFoundError(error)) {
      throw new Error(
        'SQLite Prisma client artifacts are missing. Run `pnpm --filter @skydrop/db db:generate-sqlite-client` or `pnpm --filter @skydrop/db db:ensure-generated` to regenerate them.'
      );
    }

    throw error;
  }
}

const PrismaClientCtor = prismaModule.PrismaClient;

if (!globalForPrisma.prismaClients) {
  globalForPrisma.prismaClients = {};
}

const existingClient = globalForPrisma.prismaClients[clientKey];

let prismaInstance: PostgresPrismaClient;

if (existingClient) {
  prismaInstance = existingClient;
} else {
  if (isSqlite) {
    prismaInstance = new PrismaClientCtor({
      log:
        process.env.NODE_ENV === 'development'
          ? ['query', 'error', 'warn']
          : ['error'],
    } as any);
  } else {
    const connectionString = process.env.DATABASE_URL;
    const pool = new Pool({ connectionString });
    const adapter = new PrismaPg(pool);
    prismaInstance = new PrismaClientCtor({
      adapter,
      log:
        process.env.NODE_ENV === 'development'
          ? ['query', 'error', 'warn']
          : ['error'],
    } as any);
  }
}

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prismaClients[clientKey] = prismaInstance;
}

export const prisma = prismaInstance as PostgresPrismaClient;
// Note: Prisma namespace is exported via 'export type { Prisma }' at the top
// PrismaNamespace is used internally but not exported to avoid shadowing the namespace
