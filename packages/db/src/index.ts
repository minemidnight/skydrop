import {
  PrismaClient as PostgresPrismaClient,
  Prisma as PostgresPrisma,
} from './generated/client/index.js';
import {
  PrismaClient as SqlitePrismaClient,
  Prisma as SqlitePrisma,
} from './generated/sqlite-client/index.js';

// Export all types and enums from the generated Postgres client by default
export * from './generated/client/index.js';

type PrismaClientMap = {
  postgres?: PostgresPrismaClient;
  sqlite?: SqlitePrismaClient;
};

const globalForPrisma = globalThis as unknown as { prismaClients?: PrismaClientMap };

const isSqlite = process.env.DB_PROVIDER === 'sqlite';
const clientKey: keyof PrismaClientMap = isSqlite ? 'sqlite' : 'postgres';
const PrismaClientCtor = isSqlite ? SqlitePrismaClient : PostgresPrismaClient;
const PrismaNamespace = isSqlite ? SqlitePrisma : PostgresPrisma;

if (!globalForPrisma.prismaClients) {
  globalForPrisma.prismaClients = {};
}

const existingClient = globalForPrisma.prismaClients[clientKey];

const prismaInstance =
  existingClient ??
  new PrismaClientCtor({
    log:
      process.env.NODE_ENV === 'development'
        ? ['query', 'error', 'warn']
        : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prismaClients[clientKey] = prismaInstance;
}

export const prisma = prismaInstance as PostgresPrismaClient;
export { PrismaNamespace as Prisma };
