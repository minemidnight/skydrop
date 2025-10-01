#!/usr/bin/env tsx
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const projectRoot = join(__dirname, '..');
const prismaDir = join(projectRoot, 'packages/db/prisma');
const baseSchemaPath = join(prismaDir, 'schema.prisma');
const generatedClientDir = join(projectRoot, 'packages/db/src/generated/client');
const requiredGeneratedFiles = [
  join(generatedClientDir, 'index.js'),
  join(generatedClientDir, 'index.d.ts'),
  join(generatedClientDir, 'package.json'),
];

function collectSchemaFiles(dir: string): string[] {
  const entries = readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];

  for (const entry of entries) {
    const entryPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectSchemaFiles(entryPath));
    } else if (entry.isFile() && entry.name.endsWith('.prisma')) {
      files.push(entryPath);
    }
  }

  return files;
}

function exitWithMessage(message: string): never {
  console.error(`❌ ${message}`);
  console.error('   Run `pnpm --filter @skydrop/db db:generate` to regenerate Prisma artifacts.');
  process.exit(1);
}

function ensureGeneratedClientExists(): void {
  if (!existsSync(generatedClientDir)) {
    exitWithMessage('Prisma client directory is missing.');
  }

  const missingFiles = requiredGeneratedFiles.filter(path => !existsSync(path));
  if (missingFiles.length > 0) {
    exitWithMessage(`Missing generated Prisma client files: ${missingFiles.map(file => file.split('packages/db/')[1] ?? file).join(', ')}`);
  }
}

function ensureGeneratedClientFresh(): void {
  const schemaFiles = [baseSchemaPath, ...collectSchemaFiles(prismaDir)].filter(Boolean);

  if (schemaFiles.length === 0) {
    console.warn('⚠️ No Prisma schema files found to validate freshness.');
    return;
  }

  const latestSchemaChange = Math.max(...schemaFiles.map(file => statSync(file).mtimeMs));
  const latestClientArtifact = Math.max(...requiredGeneratedFiles.map(file => statSync(file).mtimeMs));

  if (latestSchemaChange > latestClientArtifact) {
    exitWithMessage('Detected newer Prisma schema changes than generated client artifacts.');
  }
}

try {
  ensureGeneratedClientExists();
  ensureGeneratedClientFresh();
  console.log('✅ Prisma client artifacts present and up to date.');
} catch (error) {
  if (error instanceof Error) {
    exitWithMessage(error.message);
  }
  exitWithMessage('Unknown error while verifying Prisma client artifacts.');
}
