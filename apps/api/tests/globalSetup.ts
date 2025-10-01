import { execSync } from 'child_process';
import { existsSync, readdirSync, rmSync, statSync } from 'fs';
import { join } from 'path';

import { configurePrismaEngines } from '../../../packages/db/src/testing/configurePrismaEngines';
import { prepareSqliteSchema } from '../../../packages/db/src/testing/prepareSqliteSchema';

const REQUIRED_SQLITE_CLIENT_FILES = ['index.js', 'index.d.ts', 'package.json'] as const;

function collectSchemaFiles(prismaDir: string): string[] {
  return readdirSync(prismaDir)
    .filter(entry => entry.endsWith('.prisma'))
    .map(entry => join(prismaDir, entry));
}

function shouldRegenerateSqliteClient(projectRoot: string): boolean {
  const prismaDir = join(projectRoot, 'packages/db/prisma');
  const sqliteClientDir = join(projectRoot, 'packages/db/src/generated/sqlite-client');

  const schemaFiles = collectSchemaFiles(prismaDir);
  if (schemaFiles.length === 0) {
    return false;
  }

  const missingArtifacts = REQUIRED_SQLITE_CLIENT_FILES.some(file =>
    !existsSync(join(sqliteClientDir, file))
  );

  if (missingArtifacts) {
    return true;
  }

  const latestSchemaChange = Math.max(...schemaFiles.map(file => statSync(file).mtimeMs));
  const latestArtifactChange = Math.max(
    ...REQUIRED_SQLITE_CLIENT_FILES.map(file => statSync(join(sqliteClientDir, file)).mtimeMs)
  );

  return latestSchemaChange > latestArtifactChange;
}

function ensureSqliteClient(projectRoot: string) {
  if (!shouldRegenerateSqliteClient(projectRoot)) {
    return;
  }

  console.warn('SQLite Prisma client artifacts are missing or stale. Regenerating...');
  execSync('pnpm --filter @skydrop/db db:generate-sqlite-client', {
    cwd: projectRoot,
    stdio: 'inherit',
  });
}

export default async function setup() {
  console.warn('\nSetting up ephemeral test database...');

  // Define paths relative to this file's location
  const testDir = __dirname;
  const projectRoot = join(testDir, '../../..');
  const dbUrl = `file:${join(testDir, './test.db')}`;

  // Validate we're in test environment to prevent accidental production data loss
  if (process.env.NODE_ENV !== 'test') {
    console.error(
      '❌ ERROR: Test setup attempted outside of test environment!'
    );
    console.error('   This could potentially damage production data.');
    console.error('   Make sure NODE_ENV=test is set before running tests.');
    process.exit(1);
  }

  // Validate database URL is a test file to prevent accidental production database operations
  if (!dbUrl.startsWith('file:') || !dbUrl.includes('test.db')) {
    console.error(
      '❌ ERROR: Test database URL does not appear to be a test file!'
    );
    console.error(`   Database URL: ${dbUrl}`);
    console.error('   Expected: file:.../test.db');
    process.exit(1);
  }

  // Set the DATABASE_URL, DB_PROVIDER and NODE_ENV environment variables for the setup process.
  // This will be used by the Prisma CLI command.
  process.env.DATABASE_URL = dbUrl;
  process.env.DB_PROVIDER = 'sqlite';
  process.env.NODE_ENV = 'test';

  // Clean up any existing test database files to ensure a fresh start.
  rmSync(join(testDir, 'test.db'), { force: true });
  rmSync(join(testDir, 'test.db-journal'), { force: true });

  console.warn(`Ephemeral database will be created at: ${dbUrl}`);
  ensureSqliteClient(projectRoot);
  const sqliteSchemaDir = prepareSqliteSchema({ projectRoot });
  configurePrismaEngines(projectRoot);

  try {
    // For test environment, we should use the test schema (which is already SQLite)
    // The prisma.config.ts will automatically select the right schema based on NODE_ENV=test

    // Execute `prisma db push` within the context of the `@skydrop/db` package.
    // This command correctly uses the `prisma.config.ts` to locate the multi-file schema
    // and applies it to the test database specified by the overridden DATABASE_URL.
    console.warn('Pushing test schema to the test database...');
    execSync(
      `cd packages/db && NODE_ENV=test DATABASE_URL="${dbUrl}" pnpm exec prisma db push --schema "${sqliteSchemaDir}" --accept-data-loss --skip-generate`,
      {
        cwd: projectRoot,
        stdio: 'inherit',
      }
    );

    console.warn('Test database setup complete.');
  } catch (error) {
    console.error('❌ Failed to set up the test database.');
    console.error((error as Error).message);
    process.exit(1);
  }

  rmSync(sqliteSchemaDir, { recursive: true, force: true });
}
