#!/usr/bin/env tsx
import { execSync } from 'node:child_process';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const projectRoot = join(__dirname, '..');
const prismaDir = join(projectRoot, 'packages/db/prisma');
const baseSchemaPath = join(prismaDir, 'schema.prisma');
const generatedRoot = join(projectRoot, 'packages/db/src/generated');
type GeneratedTarget = {
  label: string;
  directory: string;
  ensure?: () => void;
};

function runDbScript(scriptName: string): void {
  execSync(`pnpm --filter @skydrop/db run ${scriptName}`, {
    cwd: projectRoot,
    stdio: 'inherit',
  });
}

const generatedTargets: GeneratedTarget[] = [
  {
    label: 'primary Prisma client',
    directory: join(generatedRoot, 'client'),
    ensure: () => runDbScript('db:generate-postgres-client'),
  },
  {
    label: 'SQLite Prisma client',
    directory: join(generatedRoot, 'sqlite-client'),
    ensure: () => runDbScript('db:generate-sqlite-client'),
  },
];
const requiredFiles = ['index.js', 'index.d.ts', 'package.json'] as const;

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

function ensureGeneratedClientsExist(): void {
  for (const target of generatedTargets) {
    if (!existsSync(target.directory)) {
      if (target.ensure) {
        console.log(`ℹ️ ${target.label} directory missing. Regenerating...`);
        target.ensure();
      } else {
        exitWithMessage(
          `${target.label} directory is missing at ${target.directory.split('packages/db/')[1] ?? target.directory}.`
        );
      }
    }

    const missingFiles = requiredFiles
      .map(file => join(target.directory, file))
      .filter(file => !existsSync(file));

    if (missingFiles.length > 0) {
      if (target.ensure) {
        console.log(`ℹ️ Regenerating ${target.label} to restore missing artifacts...`);
        target.ensure();
      } else {
        exitWithMessage(
          `Missing files for ${target.label}: ${missingFiles
            .map(file => file.split('packages/db/')[1] ?? file)
            .join(', ')}`
        );
      }
    }

    const stillMissing = requiredFiles
      .map(file => join(target.directory, file))
      .filter(file => !existsSync(file));

    if (stillMissing.length > 0) {
      exitWithMessage(
        `Missing files for ${target.label} after regeneration: ${stillMissing
          .map(file => file.split('packages/db/')[1] ?? file)
          .join(', ')}`
      );
    }
  }
}

function ensureGeneratedClientsFresh(): void {
  const schemaFiles = [baseSchemaPath, ...collectSchemaFiles(prismaDir)].filter(Boolean);

  if (schemaFiles.length === 0) {
    console.warn('⚠️ No Prisma schema files found to validate freshness.');
    return;
  }

  const latestSchemaChange = Math.max(...schemaFiles.map(file => statSync(file).mtimeMs));

  for (const target of generatedTargets) {
    const artifactTimes = requiredFiles.map(file => statSync(join(target.directory, file)).mtimeMs);
    const latestArtifactChange = Math.max(...artifactTimes);

    if (latestSchemaChange > latestArtifactChange) {
      if (target.ensure) {
        console.log(`ℹ️ ${target.label} is older than schema changes. Regenerating...`);
        target.ensure();
        const refreshedArtifactTimes = requiredFiles.map(file => statSync(join(target.directory, file)).mtimeMs);
        const refreshedLatestArtifactChange = Math.max(...refreshedArtifactTimes);

        if (latestSchemaChange > refreshedLatestArtifactChange) {
          exitWithMessage('Detected newer Prisma schema changes than generated client artifacts after regeneration.');
        }
      } else {
        exitWithMessage('Detected newer Prisma schema changes than generated client artifacts.');
      }
    }
  }
}

try {
  ensureGeneratedClientsExist();
  ensureGeneratedClientsFresh();
  console.log('✅ Prisma client artifacts present and up to date.');
} catch (error) {
  if (error instanceof Error) {
    exitWithMessage(error.message);
  }
  exitWithMessage('Unknown error while verifying Prisma client artifacts.');
}
