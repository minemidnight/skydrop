import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { existsSync, mkdirSync, rmSync, copyFileSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Helper function to prepare SQLite schema
function prepareSqliteSchema(projectRoot: string, targetDir: string, generatorOutput: string): string {
  const prismaDir = join(projectRoot, 'packages', 'db', 'prisma');

  rmSync(targetDir, { recursive: true, force: true });
  mkdirSync(targetDir, { recursive: true });

  for (const entry of readdirSync(prismaDir)) {
    if (!entry.endsWith('.prisma')) {
      continue;
    }

    const sourcePath = join(prismaDir, entry);
    const targetPath = join(targetDir, entry);

    if (entry === 'schema.prisma') {
      const content = readFileSync(sourcePath, 'utf8');
      const updated = content
        .replace(/provider\s*=\s*"postgresql"/, 'provider = "sqlite"')
        .replace(/binaryTargets\s*=\s*\[[^\]]*\]/, 'binaryTargets = ["native"]')
        .replace(
          /output\s*=\s*"[^"]+"/,
          generatorOutput ? `output = "${generatorOutput}"` : '$&'
        );

      writeFileSync(targetPath, updated, 'utf8');
      continue;
    }

    copyFileSync(sourcePath, targetPath);
  }

  return targetDir;
}

export default async function globalSetup() {
  console.log('Setting up SQLite database for tests...');

  // Set environment variables BEFORE any Prisma imports
  const testDbPath = join(__dirname, '..', '.test-db', 'test.db');
  const testDbDir = dirname(testDbPath);
  const dbPackagePath = join(__dirname, '..', '..', '..', 'packages', 'db');

  // Create test db directory if it doesn't exist
  if (!existsSync(testDbDir)) {
    mkdirSync(testDbDir, { recursive: true });
  }

  // Remove existing test database to start fresh
  if (existsSync(testDbPath)) {
    rmSync(testDbPath);
    console.log('  Removed old test database');
  }

  // Set environment variables
  process.env.DB_PROVIDER = 'sqlite';
  process.env.DATABASE_URL = `file:${testDbPath}`;

  console.log(`  DB_PROVIDER: ${process.env.DB_PROVIDER}`);
  console.log(`  DATABASE_URL: ${process.env.DATABASE_URL}`);

  // Generate SQLite Prisma client
  try {
    console.log('  Generating SQLite Prisma client...');
    execSync('pnpm --filter @skydrop/db db:generate-sqlite-client', {
      cwd: join(__dirname, '..', '..', '..'),
      stdio: 'inherit',
    });
    console.log('  SQLite Prisma client generated');
  } catch (error) {
    console.error('  Failed to generate SQLite client:', error);
    throw error;
  }

  // Push schema to create tables
  const tmpSchemaDir = join(dbPackagePath, 'prisma-sqlite-tmp-test');
  const projectRoot = join(__dirname, '..', '..', '..');

  try {
    console.log('  Preparing SQLite schema...');
    const sqliteSchemaPath = prepareSqliteSchema(
      projectRoot,
      tmpSchemaDir,
      '../src/generated/sqlite-client'
    );
    console.log('  SQLite schema prepared');

    console.log('  Creating database tables...');
    execSync(`pnpm exec prisma db push --skip-generate --schema "${sqliteSchemaPath}"`, {
      cwd: dbPackagePath,
      env: {
        ...process.env,
        DB_PROVIDER: 'sqlite',
        DATABASE_URL: `file:${testDbPath}`,
      },
      stdio: 'inherit',
    });
    console.log('  Database tables created');

    // Clean up temporary schema directory
    rmSync(tmpSchemaDir, { recursive: true, force: true });
  } catch (error) {
    console.error('  Failed to push database schema:', error);
    // Clean up on error
    if (existsSync(tmpSchemaDir)) {
      rmSync(tmpSchemaDir, { recursive: true, force: true });
    }
    throw error;
  }

  console.log('SQLite database setup complete');

  // Return a teardown function
  return async () => {
    console.log('Cleaning up test database...');
    if (existsSync(testDbPath)) {
      rmSync(testDbPath);
      console.log('  Test database removed');
    }
  };
}
