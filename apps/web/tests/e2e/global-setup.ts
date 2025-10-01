import { spawn } from 'node:child_process';
import {
  copyFileSync,
  createWriteStream,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import type { FullConfig } from '@playwright/test';

import { seedTestData } from './utils/seed-test-data';
import { configurePrismaEngines } from '../../../../packages/db/src/testing/configurePrismaEngines';

const API_PORT = process.env.PLAYWRIGHT_API_PORT ?? '47201';
const APP_PORT = process.env.PLAYWRIGHT_APP_PORT ?? '47200';
const API_URL = process.env.PLAYWRIGHT_API_URL ?? `http://localhost:${API_PORT}`;
const APP_URL = process.env.PLAYWRIGHT_APP_URL ?? `http://localhost:${APP_PORT}`;

function delay(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function runCommand(
  command: string,
  args: string[],
  options: {
    cwd: string;
    env: NodeJS.ProcessEnv;
  }
) {
  return new Promise<void>((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: options.cwd,
      env: options.env,
      stdio: 'inherit',
    });

    child.on('error', reject);
    child.on('exit', code => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`${command} ${args.join(' ')} exited with code ${code}`));
      }
    });
  });
}

function prepareSqliteSchema(projectRoot: string): string {
  const prismaDir = path.join(projectRoot, 'packages/db/prisma');
  const tempSchemaDir = path.join(projectRoot, 'packages/db/prisma-test-tmp');

  rmSync(tempSchemaDir, { recursive: true, force: true });
  mkdirSync(tempSchemaDir, { recursive: true });

  for (const entry of readdirSync(prismaDir)) {
    if (!entry.endsWith('.prisma')) continue;

    if (entry === 'test.prisma') {
      // Skip dedicated SQLite datasource definitions to avoid duplicate datasources
      // when preparing the temporary schema for Playwright runs.
      continue;
    }

    const source = path.join(prismaDir, entry);
    const target = path.join(tempSchemaDir, entry);

    if (entry === 'schema.prisma') {
      const content = readFileSync(source, 'utf8');
      const updated = content
        .replace(/provider\s*=\s*"postgresql"/, 'provider = "sqlite"')
        .replace(/binaryTargets\s*=\s*\[[^\]]*\]/, 'binaryTargets = ["native"]');
      writeFileSync(target, updated, 'utf8');
    } else {
      copyFileSync(source, target);
    }
  }

  return tempSchemaDir;
}

export default async function globalSetup(_config: FullConfig) {
  const __filename = fileURLToPath(import.meta.url);
  const __dirname = path.dirname(__filename);
  const repoRoot = path.resolve(__dirname, '../../../..');
  const tmpDir = path.resolve(__dirname, '../.tmp');
  const dbPath = path.join(tmpDir, 'playwright.db');
  const dbUrl = `file:${dbPath}`;
  const apiLogPath = path.join(tmpDir, 'api.log');

  mkdirSync(tmpDir, { recursive: true });
  rmSync(dbPath, { force: true });
  rmSync(`${dbPath}-journal`, { force: true });
  rmSync(apiLogPath, { force: true });

  const sharedEnv = {
    ...process.env,
    NODE_ENV: 'test',
    DB_PROVIDER: 'sqlite',
    DATABASE_URL: dbUrl,
  } satisfies NodeJS.ProcessEnv;

  const sqliteSchemaDir = prepareSqliteSchema(repoRoot);
  configurePrismaEngines(repoRoot, sharedEnv);

  await runCommand(
    'pnpm',
    [
      '--filter',
      '@skydrop/db',
      'exec',
      'prisma',
      'db',
      'push',
      '--schema',
      sqliteSchemaDir,
      '--accept-data-loss',
      '--skip-generate',
    ],
    {
      cwd: repoRoot,
      env: sharedEnv,
    }
  );

  rmSync(sqliteSchemaDir, { recursive: true, force: true });

  await seedTestData(dbUrl);

  const apiProcess = spawn(
    'pnpm',
    ['--filter', '@skydrop/api', 'exec', 'tsx', 'src/index.ts'],
    {
      cwd: repoRoot,
      env: {
        ...sharedEnv,
        PORT: API_PORT,
        VITE_APP_URL: APP_URL,
        VITE_API_URL: API_URL,
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    }
  );

  const logStream = createWriteStream(apiLogPath, { flags: 'a' });

  apiProcess.stdout?.on('data', chunk => {
    process.stdout.write(chunk);
    logStream.write(chunk);
  });
  apiProcess.stderr?.on('data', chunk => {
    process.stderr.write(chunk);
    logStream.write(chunk);
  });

  await new Promise<void>((resolve, reject) => {
    const onData = (chunk: Buffer) => {
      const text = chunk.toString();
      if (text.includes(`Server listening on http://localhost:${API_PORT}`)) {
        cleanup();
        resolve();
      }
    };

    const onError = (error: Error) => {
      cleanup();
      reject(error);
    };

    const onExit = (code: number | null) => {
      cleanup();
      reject(new Error(`API process exited during startup with code ${code}`));
    };

    const cleanup = () => {
      apiProcess.stdout?.off('data', onData);
      apiProcess.off('error', onError);
      apiProcess.off('exit', onExit);
    };

    apiProcess.stdout?.on('data', onData);
    apiProcess.on('error', onError);
    apiProcess.on('exit', onExit);
  });

  const healthUrl = `${API_URL}/api/health`;
  for (let attempt = 0; attempt < 20; attempt += 1) {
    try {
      const response = await fetch(healthUrl);
      if (response.ok) {
        break;
      }
    } catch {
      // ignore and retry
    }
    await delay(250);
  }

  process.env.PLAYWRIGHT_TEST_DB_URL = dbUrl;
  process.env.PLAYWRIGHT_API_URL = API_URL;
  process.env.PLAYWRIGHT_APP_URL = APP_URL;
  process.env.E2E_API_LOG_PATH = apiLogPath;

  return async () => {
    apiProcess.kill('SIGINT');
    await new Promise(resolve => {
      apiProcess.once('exit', () => resolve(undefined));
      setTimeout(() => {
        if (!apiProcess.killed) {
          apiProcess.kill('SIGTERM');
        }
      }, 5000);
    });
    logStream.end();
  };
}
