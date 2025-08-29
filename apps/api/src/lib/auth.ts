import { PrismaAdapter } from '@oslojs/adapter-prisma';
import { Oslo } from '@oslojs/oslo';
import { prisma } from '@skydrop/db';
import { PrismaClient } from '@prisma/client';

const adapter = new PrismaAdapter(prisma as unknown as PrismaClient);

export const oslo = new Oslo(adapter);

export const SESSION_COOKIE_NAME = 'session';

// Re-export user type for convenience
export type { User, Session } from '@prisma/client';