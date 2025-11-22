#!/usr/bin/env tsx
import { execSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { prepareSqliteSchema } from '../src/testing/prepareSqliteSchema';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const repoRoot = join(__dirname, '..', '..', '..');
const packageRoot = join(repoRoot, 'packages', 'db');
const tmpSchemaDir = join(packageRoot, 'prisma-sqlite-tmp/schema');
const tmpDbDir = join(packageRoot, '.tmp');
const tmpDbPath = join(tmpDbDir, 'sqlite-client.db');

mkdirSync(tmpDbDir, { recursive: true });

const sqliteSchemaDir = prepareSqliteSchema({
  projectRoot: repoRoot,
  targetDir: tmpSchemaDir,
  generatorOutput: '../../src/generated/sqlite-client',
});

type ExecEnv = NodeJS.ProcessEnv & {
  DATABASE_URL: string;
  DB_PROVIDER: string;
  NODE_ENV: string;
};

const execEnv: ExecEnv = {
  ...process.env,
  DATABASE_URL: process.env.DATABASE_URL ?? `file:${tmpDbPath}`,
  DB_PROVIDER: 'sqlite',
  NODE_ENV: 'test',
};

try {
  execSync(`pnpm exec prisma generate --schema "${sqliteSchemaDir}"`, {
    cwd: packageRoot,
    env: execEnv,
    stdio: 'inherit',
  });
} finally {
  rmSync(sqliteSchemaDir, { recursive: true, force: true });
}
